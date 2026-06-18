export type UserRole =
  | 'SalesRepresentative'
  | 'SolutionArchitect'
  | 'Financer'
  | 'DeliveryManager';

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  phoneNumber?: string;
}

export interface UserResponse {
  id: string;
  fullName: string;
  email: string;
  role: string;
  phoneNumber?: string;
  profilePictureUrl?: string;
  createdAt: string;
}
