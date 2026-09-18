import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RefreshRequest } from '../models/auth.model';

const ACCESS_TOKEN_KEY = 'dentalsaas.accessToken';
const REFRESH_TOKEN_KEY = 'dentalsaas.refreshToken';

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

  private storeTokens(response: AuthResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
  }
}
