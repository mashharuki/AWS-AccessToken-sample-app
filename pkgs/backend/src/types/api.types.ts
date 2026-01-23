export interface ErrorResponse {
  error: string;
  details?: unknown;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface SignupRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: {
    id: string;
    username: string;
  };
  csrfToken?: string;
}

export interface SignupResponse extends LoginResponse {}

export interface RefreshResponse {
  accessToken: string;
  expiresIn: number;
}

export interface UserProfileResponse {
  id: string;
  username: string;
}

export interface UpdateProfileRequest {
  username?: string;
}

export interface ProtectedResponse {
  message: string;
  user: {
    id: string;
    username: string;
  };
  timestamp: number;
}
