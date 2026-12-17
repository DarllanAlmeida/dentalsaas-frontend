import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { extractErrorMessage } from '../../shared/http-error';
import { SpecialtyService } from '../../core/services/specialty';

@Component({
  selector: 'app-specialties',
  imports: [ReactiveFormsModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './specialties.html',
  styleUrl: './specialties.scss',
})
export class Specialties {
  private readonly specialtyService = inject(SpecialtyService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly searchTerm = signal('');

  readonly showCreateModal = signal(false);
  readonly creating = signal(false);
  readonly createError = signal<string | null>(null);

  private readonly specialties = signal<{ id: number; name: string; description: string }[]>([]);

  readonly filteredSpecialties = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.specialties();
    }
    return this.specialties().filter((specialty) => specialty.name.toLowerCase().includes(term));
  });

  readonly form = this.fb.group({
    name: ['', Validators.required],
    description: [''],
  });

  constructor() {
    this.loadSpecialties();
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

    const { name, description } = this.form.getRawValue();
    this.creating.set(true);
    this.createError.set(null);

    this.specialtyService.create({ name: name ?? '', description: description ?? '' }).subscribe({
      next: () => {
        this.creating.set(false);
        this.showCreateModal.set(false);
        this.loadSpecialties();
      },
      error: (error: unknown) => {
        this.creating.set(false);
        this.createError.set(
          extractErrorMessage(error, 'No se pudo crear la especialidad. Inténtalo de nuevo.'),
        );
      },
    });
  }

  private loadSpecialties(): void {
    this.loading.set(true);
    this.specialtyService.getAll().subscribe((specialties) => {
      this.specialties.set(
        specialties.map((specialty) => ({
          id: specialty.id,
          name: specialty.name,
          description: specialty.description ?? '—',
        })),
      );
      this.loading.set(false);
    });
  }
}
