import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import { DemoRequestService } from '../../core/services/demo-request';
import { extractErrorMessage } from '../../shared/http-error';

interface PricingPlan {
  name: string;
  tagline: string;
  price: string;
  priceSuffix?: string;
  featured: boolean;
  features: string[];
}

// Purely illustrative - no billing/subscription logic exists behind this yet. Prices are
// indicative on purpose (see the disclaimer under the pricing grid in the template); the
// top tier deliberately has none since multi-site deals are quoted individually.
const PRICING_PLANS: PricingPlan[] = [
  {
    name: 'Básico',
    tagline: 'Para clínicas pequeñas',
    price: 'Desde 49€',
    priceSuffix: '/mes',
    featured: false,
    features: ['Gestión de pacientes y citas', 'Historial clínico', 'Hasta 1 doctor'],
  },
  {
    name: 'Pro',
    tagline: 'Para clínicas con varios doctores',
    price: 'Desde 99€',
    priceSuffix: '/mes',
    featured: true,
    features: [
      'Todo lo de Básico',
      'Radar de huecos (lista de espera automática)',
      'Odontograma y planes de tratamiento',
      'Hasta 5 doctores',
      'Reportes e informes',
    ],
  },
  {
    name: 'Clínica',
    tagline: 'Para clínicas grandes o multi-sede',
    price: 'Consultar',
    featured: false,
    features: [
      'Todo lo de Pro',
      'Doctores ilimitados',
      'Soporte prioritario',
      'Multi-sede (próximamente)',
    ],
  },
];

@Component({
  selector: 'app-landing',
  imports: [ReactiveFormsModule, MatIconModule, MatProgressSpinnerModule, RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
})
export class Landing {
  private readonly fb = inject(FormBuilder);
  private readonly demoRequestService = inject(DemoRequestService);

  readonly pricingPlans = PRICING_PLANS;

  readonly demoSubmitted = signal(false);
  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);

  readonly demoForm = this.fb.group({
    fullName: ['', Validators.required],
    clinicName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    consentAccepted: [false, Validators.requiredTrue],
  });

  submitDemoRequest(): void {
    if (this.submitting()) {
      return;
    }

    if (this.demoForm.invalid) {
      this.demoForm.markAllAsTouched();
      return;
    }

    const { fullName, clinicName, email, phone, consentAccepted } = this.demoForm.getRawValue();

    this.submitting.set(true);
    this.submitError.set(null);

    this.demoRequestService
      .create({
        name: fullName ?? '',
        clinicName: clinicName ?? '',
        email: email ?? '',
        phone: phone ?? '',
        consentAccepted: consentAccepted ?? false,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.demoSubmitted.set(true);
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.submitError.set(
            extractErrorMessage(error, 'No se pudo enviar la solicitud. Inténtalo de nuevo en unos minutos.'),
          );
        },
      });
  }
}
