import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';

import { Appointment, AppointmentStatus } from '../../core/models/appointment.model';
import { Doctor } from '../../core/models/doctor.model';
import { Patient } from '../../core/models/patient.model';
import { AppointmentService } from '../../core/services/appointment';
import { DoctorService } from '../../core/services/doctor';
import { PatientService } from '../../core/services/patient';

interface UpcomingAppointmentRow {
  id: number;
  time: string;
  patientName: string;
  doctorName: string;
  reason: string;
  status: AppointmentStatus;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Pendiente',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

@Component({
  selector: 'app-dashboard',
  imports: [MatIconModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly appointmentService = inject(AppointmentService);
  private readonly patientService = inject(PatientService);
  private readonly doctorService = inject(DoctorService);

  readonly loading = signal(true);
  readonly appointmentsToday = signal(0);
  readonly confirmedToday = signal(0);
  readonly cancelledToday = signal(0);
  readonly newPatientsToday = signal(0);
  readonly upcomingAppointments = signal<UpcomingAppointmentRow[]>([]);

  constructor() {
    forkJoin({
      appointments: this.appointmentService.getAll(),
      patients: this.patientService.getAll(),
      doctors: this.doctorService.getAll(),
    }).subscribe(({ appointments, patients, doctors }) => {
      this.computeStats(appointments, patients);
      this.computeUpcoming(appointments, patients, doctors);
      this.loading.set(false);
    });
  }

  statusLabel(status: AppointmentStatus): string {
    return STATUS_LABELS[status];
  }

  private computeStats(appointments: Appointment[], patients: Patient[]): void {
    const todayAppointments = appointments.filter((appointment) => this.isToday(appointment.dateTime));

    this.appointmentsToday.set(todayAppointments.length);
    this.confirmedToday.set(
      todayAppointments.filter((appointment) => appointment.status === 'CONFIRMED').length,
    );
    this.cancelledToday.set(
      todayAppointments.filter((appointment) => appointment.status === 'CANCELLED').length,
    );
    this.newPatientsToday.set(patients.filter((patient) => this.isToday(patient.createdAt)).length);
  }

  private computeUpcoming(appointments: Appointment[], patients: Patient[], doctors: Doctor[]): void {
    const patientsById = new Map(patients.map((patient) => [patient.id, patient]));
    const doctorsById = new Map(doctors.map((doctor) => [doctor.id, doctor]));
    const now = new Date();

    const rows = appointments
      .filter(
        (appointment) =>
          appointment.status !== 'CANCELLED' &&
          this.isToday(appointment.dateTime) &&
          new Date(appointment.dateTime) >= now,
      )
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
      .slice(0, 8)
      .map((appointment) => {
        const patient = patientsById.get(appointment.patientId);
        const doctor = doctorsById.get(appointment.doctorId);

        return {
          id: appointment.id,
          time: new Date(appointment.dateTime).toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          patientName: patient ? `${patient.name} ${patient.lastName}` : 'Paciente desconocido',
          doctorName: doctor ? `Dr. ${doctor.name} ${doctor.lastName}` : 'Sin asignar',
          reason: appointment.reason,
          status: appointment.status,
        };
      });

    this.upcomingAppointments.set(rows);
  }

  private isToday(isoDateTime: string): boolean {
    const date = new Date(isoDateTime);
    const now = new Date();
    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate()
    );
  }
}
