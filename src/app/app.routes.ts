import { Routes } from '@angular/router';

import { adminGuard } from './core/guards/admin-guard';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout').then((m) => m.MainLayout),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
        data: { title: 'Agenda de hoy' },
      },
      {
        path: 'pacientes',
        loadComponent: () => import('./features/patients/patients').then((m) => m.Patients),
        data: { title: 'Pacientes' },
      },
      {
        path: 'doctores',
        loadComponent: () => import('./features/doctors/doctors').then((m) => m.Doctors),
        data: { title: 'Doctores' },
      },
      {
        path: 'especialidades',
        loadComponent: () => import('./features/specialties/specialties').then((m) => m.Specialties),
        data: { title: 'Especialidades' },
      },
      {
        path: 'citas/nueva',
        loadComponent: () =>
          import('./features/new-appointment/new-appointment').then((m) => m.NewAppointment),
        data: { title: 'Nueva cita' },
      },
      {
        path: 'solicitudes-demo',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/demo-requests/demo-requests').then((m) => m.DemoRequests),
        data: { title: 'Solicitudes de demo' },
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
