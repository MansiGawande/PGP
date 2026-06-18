import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProfileService } from '../../core/services/profile.service';
import { AuthService } from '../../core/services/auth.service';
import { UserResponse } from '../../core/models/user.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  profile      = signal<UserResponse | null>(null);
  loading      = signal(true);
  saving       = signal(false);
  uploading    = signal(false);
  error        = signal('');
  success      = signal('');

  form = this.fb.group({
    fullName:    ['', [Validators.required, Validators.maxLength(200)]],
    phoneNumber: ['', [Validators.maxLength(20)]]
  });

  get apiBase() { return environment.apiUrl.replace('/api', ''); }

  get roleLabel(): string {
    const r = this.profile()?.role ?? this.auth.currentUser()?.role;
    if (r === 'Admin')                return 'Administrator';
    if (r === 'SalesRepresentative')  return 'Sales Representative';
    if (r === 'SolutionArchitect')    return 'Solution Architect';
    if (r === 'Financer')             return 'Financer';
    if (r === 'DeliveryManager')      return 'Delivery Manager';
    return r ?? '—';
  }

  constructor(
    private profileSvc: ProfileService,
    public  auth: AuthService
  ) {}

  ngOnInit(): void {
    this.profileSvc.getProfile().subscribe({
      next: p => {
        this.profile.set(p);
        this.form.patchValue({
          fullName:    p.fullName,
          phoneNumber: p.phoneNumber ?? ''
        });
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load profile.');
        this.loading.set(false);
      }
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    const v = this.form.getRawValue();
    this.profileSvc.updateProfile({
      fullName:    v.fullName ?? undefined,
      phoneNumber: v.phoneNumber ?? undefined
    }).subscribe({
      next: () => {
        this.success.set('Profile updated successfully.');
        this.saving.set(false);
        const p = this.profile();
        if (p) {
          const updated = { ...p, fullName: v.fullName!, phoneNumber: v.phoneNumber ?? undefined };
          this.profile.set(updated);
          const user = this.auth.currentUser();
          if (user) {
            this.auth.currentUser.set({ ...user, fullName: v.fullName! });
            localStorage.setItem('pgp_user', JSON.stringify({ ...user, fullName: v.fullName! }));
          }
        }
      },
      error: (e) => {
        this.error.set(e.error?.message ?? e.error?.errors?.[0] ?? 'Update failed.');
        this.saving.set(false);
      }
    });
  }

  onPictureSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file  = input.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    this.error.set('');
    this.profileSvc.uploadPicture(file).subscribe({
      next: res => {
        this.profile.update(p => p ? { ...p, profilePictureUrl: res.profilePictureUrl } : p);
        this.uploading.set(false);
        this.success.set('Profile picture updated.');
        input.value = '';
      },
      error: (e) => {
        this.error.set(e.error?.message ?? 'Picture upload failed.');
        this.uploading.set(false);
        input.value = '';
      }
    });
  }

  getInitials(name: string): string {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }
}
