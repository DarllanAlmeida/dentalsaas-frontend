import { Component, inject, signal } from '@angular/core';

import { DemoRequestService } from '../../core/services/demo-request';

interface DemoRequestRow {
  id: number;
  name: string;
  clinicName: string;
  email: string;
  phone: string;
  requestedAt: string;
}

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

@Component({
  selector: 'app-demo-requests',
  imports: [],
  templateUrl: './demo-requests.html',
  styleUrl: './demo-requests.scss',
})
export class DemoRequests {
  private readonly demoRequestService = inject(DemoRequestService);

  readonly loading = signal(true);
  readonly rows = signal<DemoRequestRow[]>([]);

  constructor() {
    this.demoRequestService.getAll().subscribe((demoRequests) => {
      this.rows.set(
        demoRequests.map((demoRequest) => ({
          id: demoRequest.id,
          name: demoRequest.name,
          clinicName: demoRequest.clinicName,
          email: demoRequest.email,
          phone: demoRequest.phone || '—',
          requestedAt: this.formatDateTime(demoRequest.createdAt),
        })),
      );
      this.loading.set(false);
    });
  }

  private formatDateTime(isoDateTime: string): string {
    const date = new Date(isoDateTime);
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day} ${MONTH_LABELS[date.getMonth()]} ${date.getFullYear()} · ${hours}:${minutes}`;
  }
}
