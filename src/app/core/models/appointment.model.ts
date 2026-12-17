export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: number;
  patientId: number;
  doctorId: number;
  dateTime: string;
  reason: string;
  status: AppointmentStatus;
}

export interface CreateAppointmentRequest {
  patientId: number;
  doctorId: number;
  dateTime: string;
  reason: string;
}
