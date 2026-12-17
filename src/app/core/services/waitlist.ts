import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CreateWaitlistEntryRequest, WaitlistEntry } from '../models/waitlist.model';

@Injectable({ providedIn: 'root' })
export class WaitlistService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<WaitlistEntry[]> {
    return this.http.get<WaitlistEntry[]>(`${environment.apiBaseUrl}/api/waitlist`);
  }

  create(request: CreateWaitlistEntryRequest): Observable<WaitlistEntry> {
    return this.http.post<WaitlistEntry>(`${environment.apiBaseUrl}/api/waitlist`, request);
  }
}
