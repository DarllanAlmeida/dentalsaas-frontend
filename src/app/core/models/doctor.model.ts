export interface Doctor {
  id: number;
  name: string;
  lastName: string;
  email: string;
  active: boolean;
  specialtyId: number | null;
}

export interface CreateDoctorRequest {
  name: string;
  lastName: string;
  email: string;
  specialtyId: number;
}
