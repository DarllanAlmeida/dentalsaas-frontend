export interface Patient {
  id: number;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  active: boolean;
  createdAt: string;
}

export interface CreatePatientRequest {
  name: string;
  lastName: string;
  email: string;
  phone: string;
}
