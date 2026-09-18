import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RefreshRequest } from '../models/auth.model';

const ACCESS_TOKEN_KEY = 'dentalsaas.accessToken';
const REFRESH_TOKEN_KEY = 'dentalsaas.refreshToken';
const CLINIC_NAME_KEY = 'dentalsaas.clinicName';

export interface CurrentUser {
  email: string;
  role: string;
}

/**
 * Talks to /api/auth/*. Email is unique per clinic (not globally) on the backend, so login always
 * needs a clinicId alongside the credentials - see LoginRequestDTO on the API side.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiBaseUrl}/api/auth/login`, request)
      .pipe(tap((response) => this.storeTokens(response)));
  }

  refresh(): Observable<AuthResponse> {
    const request: RefreshRequest = { refreshToken: this.getRefreshToken() ?? '' };
    return this.http
      .post<AuthResponse>(`${environment.apiBaseUrl}/api/auth/refresh`, request)
      .pipe(tap((response) => this.storeTokens(response)));
  }

  logout(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(CLINIC_NAME_KEY);
  }

  isAuthenticated(): boolean {
    return this.getAccessToken() !== null;
  }

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  getClinicName(): string | null {
    return localStorage.getItem(CLINIC_NAME_KEY);
  }

  /** Decodes the stored access token's payload; never verifies the signature (the backend does). */
  getCurrentUser(): CurrentUser | null {
    const token = this.getAccessToken();
    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1])) as { sub: string; role: string };
      return { email: payload.sub, role: payload.role };
    } catch {
      return null;
    }
  }

  private storeTokens(response: AuthResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
    localStorage.setItem(CLINIC_NAME_KEY, response.clinicName);
  }
}
