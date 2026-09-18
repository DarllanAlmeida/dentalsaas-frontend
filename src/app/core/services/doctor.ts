import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Doctor } from '../models/doctor.model';

@Injectable({ providedIn: 'root' })
export class DoctorService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(`${environment.apiBaseUrl}/api/doctors`);
  }
}
