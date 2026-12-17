import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CreatePatientRequest, Patient } from '../models/patient.model';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Patient[]> {
    return this.http.get<Patient[]>(`${environment.apiBaseUrl}/api/patients`);
  }

  create(request: CreatePatientRequest): Observable<Patient> {
    return this.http.post<Patient>(`${environment.apiBaseUrl}/api/patients`, request);
  }
}
