import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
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
        loadComponent: () => import('./shared/coming-soon/coming-soon').then((m) => m.ComingSoon),
        data: {
          icon: 'group',
          title: 'Pacientes',
          description: 'El listado de pacientes llegará en la siguiente iteración.',
        },
      },
      {
        path: 'doctores',
        loadComponent: () => import('./shared/coming-soon/coming-soon').then((m) => m.ComingSoon),
        data: {
          icon: 'medical_services',
          title: 'Doctores',
          description: 'La gestión de doctores llegará en una próxima iteración.',
        },
      },
      {
        path: 'especialidades',
        loadComponent: () => import('./shared/coming-soon/coming-soon').then((m) => m.ComingSoon),
        data: {
          icon: 'local_hospital',
          title: 'Especialidades',
          description: 'La gestión de especialidades llegará en una próxima iteración.',
        },
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
