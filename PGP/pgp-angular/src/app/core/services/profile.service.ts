import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { UserResponse } from '../models/user.model';

export interface UpdateProfileRequest {
  fullName?: string;
  phoneNumber?: string;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly apiUrl = `${environment.apiUrl}/profile`;

  constructor(private http: HttpClient) {}

  getProfile() {
    return this.http.get<UserResponse>(this.apiUrl);
  }

  updateProfile(payload: UpdateProfileRequest) {
    return this.http.put<{ message: string }>(this.apiUrl, payload);
  }

  uploadPicture(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.put<{ profilePictureUrl: string }>(`${this.apiUrl}/picture`, form);
  }
}
