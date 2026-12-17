import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CreateDemoRequest, DemoRequest } from '../models/demo-request.model';

@Injectable({ providedIn: 'root' })
export class DemoRequestService {
  private readonly http = inject(HttpClient);

  create(request: CreateDemoRequest): Observable<DemoRequest> {
    return this.http.post<DemoRequest>(`${environment.apiBaseUrl}/api/demo-requests`, request);
  }

  getAll(): Observable<DemoRequest[]> {
    return this.http.get<DemoRequest[]>(`${environment.apiBaseUrl}/api/demo-requests`);
  }
}
