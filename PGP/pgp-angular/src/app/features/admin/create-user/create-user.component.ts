import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { UserRole } from '../../../core/models/user.model';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-create-user',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './create-user.component.html',
  styleUrls: ['./create-user.component.scss']
})
export class CreateUserComponent {
  readonly roles: { value: UserRole; label: string; description: string; color: string }[] = [
    {
      value: 'SalesRepresentative',
      label: 'Sales Representative',
      description: 'Can submit intake forms and upload proposal documents.',
      color: 'sales'
    },
    {
      value: 'SolutionArchitect',
      label: 'Solution Architect',
      description: 'Can review proposals and access AI analysis results.',
      color: 'architect'
    },
    {
      value: 'Financer',
      label: 'Financer',
      description: 'Reviews cost estimates and pricing in approval workflows.',
      color: 'financer'
    },
    {
      value: 'DeliveryManager',
      label: 'Delivery Manager',
      description: 'Reviews timeline and delivery feasibility in approval workflows.',
      color: 'delivery'
    }
  ];

  form: FormGroup;

  pictureFile    = signal<File | null>(null);
  picturePreview = signal<string | null>(null);
  showPass       = signal(false);
  loading        = signal(false);
  success        = signal('');
  error          = signal('');
  createdUserId  = signal<string | null>(null);

  get apiBase() { return environment.apiUrl.replace('/api', ''); }

  constructor(
    private fb: FormBuilder,
    private userSvc: UserService,
    private router: Router
  ) {
    this.form = this.fb.group({
      fullName:    ['', [Validators.required, Validators.maxLength(200)]],
      email:       ['', [Validators.required, Validators.email]],
      password:    ['', [Validators.required, Validators.minLength(8),
                         Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)]],
      role:        ['SalesRepresentative' as UserRole, Validators.required],
      phoneNumber: ['', [Validators.pattern(/^[+\d\s\-().]{7,20}$/)]]
    });
  }

  get f() { return this.form.controls; }

  selectRole(value: UserRole): void {
    this.f['role'].setValue(value);
  }

  hasLength(min: number): boolean {
    return (this.f['password'].value?.length ?? 0) >= min;
  }
  hasUpper(): boolean  { return /[A-Z]/.test(this.f['password'].value ?? ''); }
  hasLower(): boolean  { return /[a-z]/.test(this.f['password'].value ?? ''); }
  hasDigit(): boolean  { return /\d/.test(this.f['password'].value ?? ''); }

  togglePass(): void { this.showPass.update(v => !v); }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) {
      this.error.set('Only JPG, PNG or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.error.set('Image must be under 5 MB.');
      return;
    }

    this.pictureFile.set(file);
    const reader = new FileReader();
    reader.onload = e => this.picturePreview.set(e.target?.result as string);
    reader.readAsDataURL(file);
    this.error.set('');
  }

  removePicture(): void {
    this.pictureFile.set(null);
    this.picturePreview.set(null);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    const { fullName, email, password, role, phoneNumber } = this.form.value;

    this.userSvc.createUser({
      fullName,
      email,
      password,
      role: role as UserRole,
      phoneNumber: phoneNumber || undefined
    }).subscribe({
      next: user => {
        this.createdUserId.set(user.id);
        if (this.pictureFile()) {
          this.uploadPicture(user.id, user.fullName, role as UserRole);
        } else {
          this.onSuccess(user.fullName, role as UserRole);
        }
      },
      error: err => {
        const msgs = err.error?.errors ?? [err.error?.message ?? 'Failed to create user.'];
        this.error.set(Array.isArray(msgs) ? msgs.join(' ') : msgs);
        this.loading.set(false);
      }
    });
  }

  private uploadPicture(userId: string, name: string, role: UserRole): void {
    this.userSvc.uploadProfilePictureAsAdmin(userId, this.pictureFile()!).subscribe({
      next: () => this.onSuccess(name, role),
      error: () => this.onSuccess(name, role)   // redirect even if picture fails
    });
  }

  private onSuccess(name: string, role: UserRole): void {
    const roleLabels: Record<UserRole, string> = {
      SalesRepresentative: 'Sales Representative',
      SolutionArchitect:   'Solution Architect',
      Financer:            'Financer',
      DeliveryManager:     'Delivery Manager'
    };
    const roleLabel = roleLabels[role];
    this.loading.set(false);
    // Brief success flash, then navigate to user list
    this.success.set(`${name} (${roleLabel}) created successfully!`);
    setTimeout(() => this.router.navigate(['/admin/users']), 1200);
  }
}
