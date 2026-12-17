import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Appointment } from '../../core/models/appointment.model';
import { Doctor } from '../../core/models/doctor.model';
import { Patient } from '../../core/models/patient.model';
import { AppointmentService } from '../../core/services/appointment';
import { DoctorService } from '../../core/services/doctor';
import { PatientService } from '../../core/services/patient';
import { WaitlistService } from '../../core/services/waitlist';
import { formatIsoDateEs, todayIso } from '../../shared/date';
import { extractErrorMessage } from '../../shared/http-error';

const START_HOUR = 9;
const END_HOUR = 20;
const STEP_MINUTES = 30;

interface SlotState {
  time: string;
  occupied: boolean;
  past: boolean;
  available: boolean;
}

function buildTimeSlots(): string[] {
  const slots: string[] = [];
  for (let minutes = START_HOUR * 60; minutes < END_HOUR * 60; minutes += STEP_MINUTES) {
    const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
    const mins = String(minutes % 60).padStart(2, '0');
    slots.push(`${hours}:${mins}`);
  }
  return slots;
}

const TIME_SLOTS = buildTimeSlots();

@Component({
  selector: 'app-new-appointment',
  imports: [ReactiveFormsModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './new-appointment.html',
  styleUrl: './new-appointment.scss',
})
export class NewAppointment {
  private readonly patientService = inject(PatientService);
  private readonly doctorService = inject(DoctorService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly waitlistService = inject(WaitlistService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly patients = signal<Patient[]>([]);
  readonly doctors = signal<Doctor[]>([]);
  private readonly appointments = signal<Appointment[]>([]);

  readonly selectedSlot = signal<string | null>(null);

  readonly creatingAppointment = signal(false);
  readonly appointmentError = signal<string | null>(null);

  readonly creatingWaitlistEntry = signal(false);
  readonly waitlistError = signal<string | null>(null);
  readonly waitlistSuccess = signal(false);

  readonly form = this.fb.group({
    patientId: ['', Validators.required],
    doctorId: ['', Validators.required],
    reason: ['', Validators.required],
    date: [todayIso(), Validators.required],
  });

  // Bridged into signals because `computed()` can only react to signal reads - a FormGroup's
  // value is plain RxJS state, so reading `form.getRawValue()` inside a computed() would silently
  // never re-run after the first pass (no tracked dependency), leaving derived signals stuck.
  private readonly patientIdValue = toSignal(this.form.controls.patientId.valueChanges, {
    initialValue: this.form.controls.patientId.value,
  });
  private readonly doctorIdValue = toSignal(this.form.controls.doctorId.valueChanges, {
    initialValue: this.form.controls.doctorId.value,
  });
  private readonly reasonValue = toSignal(this.form.controls.reason.valueChanges, {
    initialValue: this.form.controls.reason.value,
  });
  private readonly dateValue = toSignal(this.form.controls.date.valueChanges, {
    initialValue: this.form.controls.date.value,
  });

  readonly slots = computed<SlotState[]>(() => {
    const doctorId = this.doctorIdValue();
    const date = this.dateValue();

    if (!doctorId || !date) {
      return [];
    }

    const occupied = new Set<string>();
    for (const appointment of this.appointments()) {
      if (appointment.status === 'CANCELLED') {
        continue;
      }
      if (String(appointment.doctorId) !== String(doctorId)) {
        continue;
      }
      if (appointment.dateTime.slice(0, 10) !== date) {
        continue;
      }
      occupied.add(appointment.dateTime.slice(11, 16));
    }

    const now = new Date();
    const isToday = date === todayIso();

    return TIME_SLOTS.map((time) => {
      const past = isToday && new Date(`${date}T${time}:00`) <= now;
      return {
        time,
        occupied: occupied.has(time),
        past,
        available: !occupied.has(time) && !past,
      };
    });
  });

  readonly hasAvailableSlots = computed(() => this.slots().some((slot) => slot.available));
  readonly canOfferWaitlist = computed(() =>
    Boolean(this.patientIdValue() && this.doctorIdValue() && this.reasonValue() && this.dateValue()),
  );

  constructor() {
    this.loadData();
  }

  onDoctorOrDateChange(): void {
    this.selectedSlot.set(null);
    this.waitlistSuccess.set(false);
    this.waitlistError.set(null);
  }

  selectSlot(slot: SlotState): void {
    if (!slot.available) {
      return;
    }
    this.selectedSlot.set(slot.time);
    this.appointmentError.set(null);
  }

  submitAppointment(): void {
    if (this.creatingAppointment()) {
      return;
    }

    if (this.form.invalid || !this.selectedSlot()) {
      this.form.markAllAsTouched();
      if (!this.selectedSlot()) {
        this.appointmentError.set('Selecciona un horario disponible.');
      }
      return;
    }

    const { patientId, doctorId, reason, date } = this.form.getRawValue();
    const slot = this.selectedSlot();
    const dateTime = `${date}T${slot}:00`;

    this.creatingAppointment.set(true);
    this.appointmentError.set(null);

    this.appointmentService
      .create({
        patientId: Number(patientId),
        doctorId: Number(doctorId),
        reason: reason ?? '',
        dateTime,
      })
      .subscribe({
        next: () => {
          this.creatingAppointment.set(false);

          // The dashboard only ever shows today's appointments, so a non-today booking would
          // otherwise vanish silently on navigation - this is the only feedback the user gets
          // that it was actually created. Uses MatSnackBar specifically (rather than an inline
          // message on this page) because it survives the navigate() below; an inline message
          // would be destroyed along with this component before anyone could read it.
          if (date && date !== todayIso()) {
            this.snackBar.open(`Cita creada para el ${formatIsoDateEs(date)} a las ${slot}`, 'Cerrar', {
              duration: 5000,
            });
          }

          this.router.navigate(['/dashboard']);
        },
        error: (error: unknown) => {
          this.creatingAppointment.set(false);
          const isConflict = error instanceof HttpErrorResponse && error.status === 409;
          this.appointmentError.set(
            isConflict
              ? 'Ese horario ya no está disponible. Elige otro.'
              : extractErrorMessage(error, 'No se pudo crear la cita. Inténtalo de nuevo.'),
          );
          if (isConflict) {
            this.selectedSlot.set(null);
            this.reloadAppointments();
          }
        },
      });
  }

  submitWaitlist(): void {
    if (this.creatingWaitlistEntry() || !this.canOfferWaitlist()) {
      this.form.markAllAsTouched();
      return;
    }

    const { patientId, doctorId, reason, date } = this.form.getRawValue();

    this.creatingWaitlistEntry.set(true);
    this.waitlistError.set(null);
    this.waitlistSuccess.set(false);

    this.waitlistService
      .create({
        patientId: Number(patientId),
        doctorId: Number(doctorId),
        reason: reason ?? '',
        preferredDate: date ?? '',
      })
      .subscribe({
        next: () => {
          this.creatingWaitlistEntry.set(false);
          this.waitlistSuccess.set(true);
        },
        error: (error: unknown) => {
          this.creatingWaitlistEntry.set(false);
          this.waitlistError.set(
            extractErrorMessage(error, 'No se pudo añadir a la lista de espera. Inténtalo de nuevo.'),
          );
        },
      });
  }

  private loadData(): void {
    this.loading.set(true);
    forkJoin({
      patients: this.patientService.getAll(),
      doctors: this.doctorService.getAll(),
      appointments: this.appointmentService.getAll(),
    }).subscribe(({ patients, doctors, appointments }) => {
      this.patients.set(patients);
      this.doctors.set(doctors);
      this.appointments.set(appointments);
      this.loading.set(false);
    });
  }

  private reloadAppointments(): void {
    this.appointmentService.getAll().subscribe((appointments) => this.appointments.set(appointments));
  }
}
