import { Component, computed, inject, signal } from '@angular/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Appointment, AppointmentStatus } from '../../core/models/appointment.model';
import { Doctor } from '../../core/models/doctor.model';
import { Patient } from '../../core/models/patient.model';
import { AppointmentService } from '../../core/services/appointment';
import { DoctorService } from '../../core/services/doctor';
import { PatientService } from '../../core/services/patient';
import { addDaysIso, fromIsoDate, formatIsoDateLong, toIsoDate, todayIso } from '../../shared/date';

interface UpcomingAppointmentRow {
  id: number;
  time: string;
  patientName: string;
  doctorName: string;
  reason: string;
  status: AppointmentStatus;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Pendiente',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

@Component({
  selector: 'app-dashboard',
  imports: [MatIconModule, MatDatepickerModule, RouterLink],
  providers: [provideNativeDateAdapter(), { provide: MAT_DATE_LOCALE, useValue: 'es-ES' }],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly appointmentService = inject(AppointmentService);
  private readonly patientService = inject(PatientService);
  private readonly doctorService = inject(DoctorService);

  readonly loading = signal(true);

  private readonly appointments = signal<Appointment[]>([]);
  private readonly patients = signal<Patient[]>([]);
  private readonly doctors = signal<Doctor[]>([]);

  readonly selectedDate = signal<string>(todayIso());
  readonly isSelectedToday = computed(() => this.selectedDate() === todayIso());
  readonly selectedDateLabel = computed(() => formatIsoDateLong(this.selectedDate()));
  readonly selectedDateAsDate = computed(() => fromIsoDate(this.selectedDate()));

  // "Pacientes nuevos" is deliberately always pinned to real today, not to the date being
  // browsed: it's a patient-acquisition metric ("how many people registered today"), not part of
  // the day's schedule - tying it to the selected date would show 0 for any future date and a
  // stale, disconnected figure for past ones, which isn't useful either way.
  readonly newPatientsToday = computed(
    () => this.patients().filter((patient) => this.isSameIsoDate(patient.createdAt, todayIso())).length,
  );

  private readonly appointmentsForSelectedDate = computed(() =>
    this.appointments().filter((appointment) => appointment.dateTime.slice(0, 10) === this.selectedDate()),
  );

  readonly appointmentsCount = computed(() => this.appointmentsForSelectedDate().length);
  readonly confirmedCount = computed(
    () => this.appointmentsForSelectedDate().filter((appointment) => appointment.status === 'CONFIRMED').length,
  );
  readonly cancelledCount = computed(
    () => this.appointmentsForSelectedDate().filter((appointment) => appointment.status === 'CANCELLED').length,
  );

  readonly appointmentsList = computed<UpcomingAppointmentRow[]>(() => {
    const patientsById = new Map(this.patients().map((patient) => [patient.id, patient]));
    const doctorsById = new Map(this.doctors().map((doctor) => [doctor.id, doctor]));
    const now = new Date();
    const isToday = this.isSelectedToday();

    return this.appointmentsForSelectedDate()
      .filter((appointment) => appointment.status !== 'CANCELLED' && (!isToday || new Date(appointment.dateTime) >= now))
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
      .slice(0, 8)
      .map((appointment) => {
        const patient = patientsById.get(appointment.patientId);
        const doctor = doctorsById.get(appointment.doctorId);

        return {
          id: appointment.id,
          time: new Date(appointment.dateTime).toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          patientName: patient ? `${patient.name} ${patient.lastName}` : 'Paciente desconocido',
          doctorName: doctor ? `Dr. ${doctor.name} ${doctor.lastName}` : 'Sin asignar',
          reason: appointment.reason,
          status: appointment.status,
        };
      });
  });

  constructor() {
    forkJoin({
      appointments: this.appointmentService.getAll(),
      patients: this.patientService.getAll(),
      doctors: this.doctorService.getAll(),
    }).subscribe(({ appointments, patients, doctors }) => {
      this.appointments.set(appointments);
      this.patients.set(patients);
      this.doctors.set(doctors);
      this.loading.set(false);
    });
  }

  statusLabel(status: AppointmentStatus): string {
    return STATUS_LABELS[status];
  }

  goToToday(): void {
    this.selectedDate.set(todayIso());
  }

  goToPreviousDay(): void {
    this.selectedDate.update((date) => addDaysIso(date, -1));
  }

  goToNextDay(): void {
    this.selectedDate.update((date) => addDaysIso(date, 1));
  }

  onDatePicked(date: Date | null): void {
    if (date) {
      this.selectedDate.set(toIsoDate(date));
    }
  }

  private isSameIsoDate(isoDateTime: string, isoDate: string): boolean {
    return isoDateTime.slice(0, 10) === isoDate;
  }
}
