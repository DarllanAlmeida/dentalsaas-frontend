import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CreateSpecialtyRequest, Specialty } from '../models/specialty.model';

@Injectable({ providedIn: 'root' })
export class SpecialtyService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Specialty[]> {
    return this.http.get<Specialty[]>(`${environment.apiBaseUrl}/api/specialties`);
  }

  create(request: CreateSpecialtyRequest): Observable<Specialty> {
    return this.http.post<Specialty>(`${environment.apiBaseUrl}/api/specialties`, request);
  }
}
