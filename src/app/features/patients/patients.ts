import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';

import { Appointment } from '../../core/models/appointment.model';
import { Doctor } from '../../core/models/doctor.model';
import { Patient } from '../../core/models/patient.model';
import { AppointmentService } from '../../core/services/appointment';
import { DoctorService } from '../../core/services/doctor';
import { PatientService } from '../../core/services/patient';

interface PatientRow {
  id: number;
  fullName: string;
  initials: string;
  avatarColor: number;
  phone: string;
  email: string;
  lastVisit: string;
  doctorName: string;
}

const AVATAR_COLOR_COUNT = 8;
const PAGE_SIZE = 8;
const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

@Component({
  selector: 'app-patients',
  imports: [ReactiveFormsModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './patients.html',
  styleUrl: './patients.scss',
})
export class Patients {
  private readonly patientService = inject(PatientService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly doctorService = inject(DoctorService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = PAGE_SIZE;

  readonly showCreateModal = signal(false);
  readonly creating = signal(false);
  readonly createError = signal<string | null>(null);

  private readonly rows = signal<PatientRow[]>([]);

  readonly filteredRows = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.rows();
    }
    return this.rows().filter(
      (row) =>
        row.fullName.toLowerCase().includes(term) ||
        row.phone.toLowerCase().includes(term) ||
        row.email.toLowerCase().includes(term),
    );
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize)));

  readonly pagedRows = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredRows().slice(start, start + this.pageSize);
  });

  readonly form = this.fb.group({
    name: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
  });

  constructor() {
    this.loadPatients();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  previousPage(): void {
    this.currentPage.update((page) => Math.max(1, page - 1));
  }

  nextPage(): void {
    this.currentPage.update((page) => Math.min(this.totalPages(), page + 1));
  }

  openCreateModal(): void {
    this.form.reset();
    this.createError.set(null);
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    if (this.creating()) {
      return;
    }
    this.showCreateModal.set(false);
  }

  submitCreate(): void {
    if (this.creating()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, lastName, email, phone } = this.form.getRawValue();
    this.creating.set(true);
    this.createError.set(null);

    this.patientService
      .create({ name: name ?? '', lastName: lastName ?? '', email: email ?? '', phone: phone ?? '' })
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.showCreateModal.set(false);
          this.loadPatients();
        },
        error: () => {
          this.creating.set(false);
          this.createError.set('No se pudo crear el paciente. Comprueba los datos e inténtalo de nuevo.');
        },
      });
  }

  private loadPatients(): void {
    this.loading.set(true);
    forkJoin({
      patients: this.patientService.getAll(),
      appointments: this.appointmentService.getAll(),
      doctors: this.doctorService.getAll(),
    }).subscribe(({ patients, appointments, doctors }) => {
      this.rows.set(this.buildRows(patients, appointments, doctors));
      this.loading.set(false);
    });
  }

  private buildRows(patients: Patient[], appointments: Appointment[], doctors: Doctor[]): PatientRow[] {
    const doctorsById = new Map(doctors.map((doctor) => [doctor.id, doctor]));
    const now = new Date();

    const lastAppointmentByPatient = new Map<number, Appointment>();
    for (const appointment of appointments) {
      if (appointment.status === 'CANCELLED' || new Date(appointment.dateTime) > now) {
        continue;
      }
      const current = lastAppointmentByPatient.get(appointment.patientId);
      if (!current || new Date(appointment.dateTime) > new Date(current.dateTime)) {
        lastAppointmentByPatient.set(appointment.patientId, appointment);
      }
    }

    return patients.map((patient) => {
      const lastAppointment = lastAppointmentByPatient.get(patient.id);
      const doctor = lastAppointment ? doctorsById.get(lastAppointment.doctorId) : undefined;

      return {
        id: patient.id,
        fullName: `${patient.name} ${patient.lastName}`,
        initials: `${patient.name.charAt(0)}${patient.lastName.charAt(0)}`.toUpperCase(),
        avatarColor: patient.id % AVATAR_COLOR_COUNT,
        phone: patient.phone || '—',
        email: patient.email,
        lastVisit: lastAppointment ? this.formatDate(lastAppointment.dateTime) : '—',
        doctorName: doctor ? `Dr. ${doctor.name} ${doctor.lastName}` : '—',
      };
    });
  }

  private formatDate(isoDateTime: string): string {
    const date = new Date(isoDateTime);
    const day = String(date.getDate()).padStart(2, '0');
    return `${day} ${MONTH_LABELS[date.getMonth()]} ${date.getFullYear()}`;
  }
}
