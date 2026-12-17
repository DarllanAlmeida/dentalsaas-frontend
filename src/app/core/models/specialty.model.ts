export interface Specialty {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
}

export interface CreateSpecialtyRequest {
  name: string;
  description: string;
}
