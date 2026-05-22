import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent {
  constructor(public auth: AuthService) {}

  get role()        { return this.auth.currentUser()?.role ?? ''; }
  get isAdmin()     { return this.role === 'Admin'; }
  get isSalesRep()  { return this.role === 'SalesRepresentative'; }
  get isArchitect() { return this.role === 'SolutionArchitect'; }

  logout(): void { this.auth.logout(); }
}
