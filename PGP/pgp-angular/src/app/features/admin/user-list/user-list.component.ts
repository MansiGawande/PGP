import {
  Component, OnInit, OnDestroy,
  signal, ViewChild, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { UserResponse } from '../../../core/models/user.model';
import { DataTableService } from '../../../core/services/data-table.service';
import { environment } from '../../../../environments/environment';
import type { Api } from 'datatables.net';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss']
})
export class UserListComponent implements OnInit, OnDestroy {
  @ViewChild('usersTable') tableRef?: ElementRef<HTMLTableElement>;

  users      = signal<UserResponse[]>([]);
  loading    = signal(true);
  deleting   = signal<string | null>(null);
  error      = signal('');
  success    = signal('');
  filterRole = signal<string>('all');

  renderTable      = signal(false);
  tableInstanceKey = signal(0);

  private dtApi: Api | null = null;

  get filtered(): UserResponse[] {
    const r = this.filterRole();
    return r === 'all' ? this.users() : this.users().filter(u => u.role === r);
  }

  get apiBase() { return environment.apiUrl.replace('/api', ''); }

  constructor(
    private userSvc: UserService,
    private dtSvc: DataTableService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.destroyTable();
  }

  load(): void {
    this.loading.set(true);
    this.destroyTable();
    this.renderTable.set(false);

    this.userSvc.getAllUsers().subscribe({
      next: users => {
        this.users.set(users);
        this.loading.set(false);
        this.mountTable();
      },
      error: () => {
        this.error.set('Failed to load users.');
        this.loading.set(false);
      }
    });
  }

  setFilter(role: string): void {
    if (role === this.filterRole()) return;

    this.destroyTable();
    this.renderTable.set(false);
    this.filterRole.set(role);

    if (this.filtered.length > 0) {
      this.tableInstanceKey.update(k => k + 1);
      this.mountTable();
    }
  }

  getInitials(name: string): string {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  roleLabel(role: string): string {
    const labels: Record<string, string> = {
      SalesRepresentative: 'Sales Representative',
      SolutionArchitect:   'Solution Architect',
      Financer:            'Financer',
      DeliveryManager:     'Delivery Manager'
    };
    return labels[role] ?? role;
  }

  confirmDelete(user: UserResponse): void {
    if (!confirm(`Delete ${user.fullName}? This cannot be undone.`)) return;
    this.deleting.set(user.id);
    this.error.set('');

    this.userSvc.deleteUser(user.id).subscribe({
      next: () => {
        this.success.set(`${user.fullName} deleted successfully.`);
        this.destroyTable();
        this.renderTable.set(false);
        this.users.update(list => list.filter(u => u.id !== user.id));
        this.deleting.set(null);
        this.mountTable();
      },
      error: () => {
        this.error.set('Failed to delete user.');
        this.deleting.set(null);
      }
    });
  }

  private mountTable(): void {
    if (this.loading() || this.filtered.length === 0) {
      this.renderTable.set(false);
      return;
    }

    this.renderTable.set(false);
    setTimeout(() => {
      this.renderTable.set(true);
      setTimeout(() => this.initTable(), 0);
    }, 0);
  }

  private initTable(): void {
    const table = this.tableRef?.nativeElement;
    if (!table || this.filtered.length === 0) return;

    this.destroyTable();
    this.dtApi = this.dtSvc.init(table, {
      pageLength: 10,
      order: [[4, 'desc']],
      nonSortable: [5],
      nonSearchable: [5]
    });
  }

  private destroyTable(): void {
    if (this.dtApi) {
      try { this.dtApi.destroy(); } catch { /* already destroyed */ }
      this.dtApi = null;
    }
    this.dtSvc.destroy(this.tableRef?.nativeElement);
  }
}
