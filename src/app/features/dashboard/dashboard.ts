import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth';

/**
 * Placeholder landing page after login. The real dashboard (sidebar nav, clinic-name header,
 * top metrics, upcoming-appointments table) is designed but not built yet - this just proves the
 * end-to-end login -> guarded route flow works.
 */
@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
