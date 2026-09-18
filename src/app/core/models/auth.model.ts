export interface LoginRequest {
  email: string;
  password: string;
  clinicId: number;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  clinicName: string;
}
