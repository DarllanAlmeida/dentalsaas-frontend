import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '../../core/services/auth';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admin',
  RECEPTIONIST: 'Recepción',
  DOCTOR: 'Doctor',
};

@Component({
  selector: 'app-main-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatIconModule],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly pageTitle = signal('');
  readonly clinicName = this.authService.getClinicName() ?? '';

  private readonly currentUser = this.authService.getCurrentUser();
  readonly roleLabel = this.currentUser ? (ROLE_LABELS[this.currentUser.role] ?? this.currentUser.role) : '';
  readonly avatarInitials = this.currentUser ? this.currentUser.email.slice(0, 2).toUpperCase() : '';

  readonly navItems: NavItem[] = [
    { label: 'Agenda', icon: 'calendar_today', path: '/dashboard' },
    { label: 'Pacientes', icon: 'group', path: '/pacientes' },
    { label: 'Doctores', icon: 'medical_services', path: '/doctores' },
    { label: 'Especialidades', icon: 'local_hospital', path: '/especialidades' },
    ...(this.currentUser?.role === 'ADMIN'
      ? [{ label: 'Solicitudes demo', icon: 'contact_mail', path: '/solicitudes-demo' }]
      : []),
  ];

  constructor() {
    this.updatePageTitle();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.updatePageTitle();
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private updatePageTitle(): void {
    let child = this.route.firstChild;
    while (child?.firstChild) {
      child = child.firstChild;
    }
    this.pageTitle.set((child?.snapshot?.data?.['title'] as string) ?? '');
  }
}
