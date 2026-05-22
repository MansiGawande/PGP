import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { UserResponse } from '../../../core/models/user.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  users = signal<UserResponse[]>([]);
  loading = signal(true);

  get salesCount()    { return this.users().filter(u => u.role === 'SalesRepresentative').length; }
  get architectCount(){ return this.users().filter(u => u.role === 'SolutionArchitect').length; }
  get totalCount()    { return this.users().length; }

  constructor(public auth: AuthService, private userSvc: UserService) {}

  ngOnInit(): void {
    this.userSvc.getAllUsers().subscribe({
      next: users => { this.users.set(users); this.loading.set(false); },
      error: ()   => this.loading.set(false)
    });
  }
}
