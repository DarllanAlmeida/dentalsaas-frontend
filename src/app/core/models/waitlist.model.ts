export interface WaitlistEntry {
  id: number;
  patientId: number;
  doctorId: number;
  reason: string;
  preferredDate: string;
  createdAt: string;
}

export interface CreateWaitlistEntryRequest {
  patientId: number;
  doctorId: number;
  reason: string;
  preferredDate: string;
}
