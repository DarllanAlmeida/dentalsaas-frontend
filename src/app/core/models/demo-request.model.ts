export interface DemoRequest {
  id: number;
  name: string;
  clinicName: string;
  email: string;
  phone: string;
  consentAccepted: boolean;
  createdAt: string;
}

export interface CreateDemoRequest {
  name: string;
  clinicName: string;
  email: string;
  phone: string;
  consentAccepted: boolean;
}
