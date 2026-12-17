import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';

import { Doctor } from '../../core/models/doctor.model';
import { Specialty } from '../../core/models/specialty.model';
import { DoctorService } from '../../core/services/doctor';
import { SpecialtyService } from '../../core/services/specialty';
import { extractErrorMessage } from '../../shared/http-error';

interface DoctorRow {
  id: number;
  fullName: string;
  initials: string;
  avatarColor: number;
  specialtyName: string;
  email: string;
}

const AVATAR_COLOR_COUNT = 8;

@Component({
  selector: 'app-doctors',
  imports: [ReactiveFormsModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './doctors.html',
  styleUrl: './doctors.scss',
})
export class Doctors {
  private readonly doctorService = inject(DoctorService);
  private readonly specialtyService = inject(SpecialtyService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly searchTerm = signal('');

  readonly showCreateModal = signal(false);
  readonly creating = signal(false);
  readonly createError = signal<string | null>(null);

  readonly specialties = signal<Specialty[]>([]);
  private readonly rows = signal<DoctorRow[]>([]);

  readonly filteredRows = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.rows();
    }
    return this.rows().filter(
      (row) =>
        row.fullName.toLowerCase().includes(term) || row.specialtyName.toLowerCase().includes(term),
    );
  });

  readonly form = this.fb.group({
    name: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    specialtyId: ['', Validators.required],
  });

  constructor() {
    this.loadData();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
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

    const { name, lastName, email, specialtyId } = this.form.getRawValue();
    this.creating.set(true);
    this.createError.set(null);

    this.doctorService
      .create({ name: name ?? '', lastName: lastName ?? '', email: email ?? '', specialtyId: Number(specialtyId) })
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.showCreateModal.set(false);
          this.loadData();
        },
        error: (error: unknown) => {
          this.creating.set(false);
          this.createError.set(extractErrorMessage(error, 'No se pudo crear el doctor. Inténtalo de nuevo.'));
        },
      });
  }

  private loadData(): void {
    this.loading.set(true);
    forkJoin({
      doctors: this.doctorService.getAll(),
      specialties: this.specialtyService.getAll(),
    }).subscribe(({ doctors, specialties }) => {
      this.specialties.set(specialties);
      this.rows.set(this.buildRows(doctors, specialties));
      this.loading.set(false);
    });
  }

  private buildRows(doctors: Doctor[], specialties: Specialty[]): DoctorRow[] {
    const specialtiesById = new Map(specialties.map((specialty) => [specialty.id, specialty]));

    return doctors.map((doctor) => {
      const specialty = doctor.specialtyId ? specialtiesById.get(doctor.specialtyId) : undefined;

      return {
        id: doctor.id,
        fullName: `Dr. ${doctor.name} ${doctor.lastName}`,
        initials: `${doctor.name.charAt(0)}${doctor.lastName.charAt(0)}`.toUpperCase(),
        avatarColor: doctor.id % AVATAR_COLOR_COUNT,
        specialtyName: specialty?.name ?? '—',
        email: doctor.email,
      };
    });
  }
}
