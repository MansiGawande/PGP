import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CreateUserRequest, UserResponse } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly apiUrl = `${environment.apiUrl}/usermanagement`;

  constructor(private http: HttpClient) {}

  createUser(payload: CreateUserRequest) {
    return this.http.post<UserResponse>(this.apiUrl, payload);
  }

  getAllUsers() {
    return this.http.get<UserResponse[]>(this.apiUrl);
  }

  getUserById(id: string) {
    return this.http.get<UserResponse>(`${this.apiUrl}/${id}`);
  }

  deleteUser(id: string) {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  /** Admin uploads a profile picture for any user via the admin endpoint. */
  uploadProfilePictureAsAdmin(userId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.put<{ profilePictureUrl: string }>(`${this.apiUrl}/${userId}/picture`, form);
  }

  /** Logged-in user updates their own profile picture. */
  uploadOwnProfilePicture(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.put<{ profilePictureUrl: string }>(`${environment.apiUrl}/profile/picture`, form);
  }
}
