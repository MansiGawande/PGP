import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  form: FormGroup;
  loading  = signal(false);
  error    = signal('');
  showPass = signal(false);

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router
  ) {
    this.form = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get email()    { return this.form.get('email')!; }
  get password() { return this.form.get('password')!; }

  togglePassword(): void { this.showPass.update(v => !v); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.form.value).subscribe({
      next: res => {
        switch (res.role) {
          case 'Admin':              this.router.navigate(['/admin/dashboard']); break;
          case 'SalesRepresentative': this.router.navigate(['/sales/proposals']); break;
          case 'SolutionArchitect':  this.router.navigate(['/sales/proposals']); break;
          case 'Financer':           this.router.navigate(['/sales/approvals']); break;
          case 'DeliveryManager':    this.router.navigate(['/sales/approvals']); break;
          default:                   this.router.navigate(['/login']);
        }
      },
      error: err => {
        this.error.set(err.error?.message ?? 'Invalid email or password.');
        this.loading.set(false);
      }
    });
  }
}
