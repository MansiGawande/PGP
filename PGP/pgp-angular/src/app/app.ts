import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent],
  template: `
    <div class="page-wrapper">
      @if (auth.isLoggedIn()) {
        <app-navbar />
      }
      <main>
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    main { flex: 1; }
  `]
})
export class App {
  constructor(public auth: AuthService) {}
}
