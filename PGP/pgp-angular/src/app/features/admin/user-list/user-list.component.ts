import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { UserResponse } from '../../../core/models/user.model';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss']
})
export class UserListComponent implements OnInit {
  users      = signal<UserResponse[]>([]);
  loading    = signal(true);
  deleting   = signal<string | null>(null);
  error      = signal('');
  success    = signal('');
  filterRole = signal<string>('all');

  get filtered() {
    const r = this.filterRole();
    return r === 'all' ? this.users() : this.users().filter(u => u.role === r);
  }

  get apiBase() { return environment.apiUrl.replace('/api', ''); }

  constructor(private userSvc: UserService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.userSvc.getAllUsers().subscribe({
      next: users => { this.users.set(users); this.loading.set(false); },
      error: ()   => { this.error.set('Failed to load users.'); this.loading.set(false); }
    });
  }

  setFilter(role: string): void { this.filterRole.set(role); }

  getInitials(name: string): string {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  confirmDelete(user: UserResponse): void {
    if (!confirm(`Delete ${user.fullName}? This cannot be undone.`)) return;
    this.deleting.set(user.id);
    this.error.set('');
    this.userSvc.deleteUser(user.id).subscribe({
      next: () => {
        this.success.set(`${user.fullName} deleted successfully.`);
        this.users.update(list => list.filter(u => u.id !== user.id));
        this.deleting.set(null);
      },
      error: () => {
        this.error.set('Failed to delete user.');
        this.deleting.set(null);
      }
    });
  }
}
