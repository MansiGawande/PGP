import { Component, OnInit, OnDestroy, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditLogService } from '../../core/services/audit-log.service';
import { AuthService } from '../../core/services/auth.service';
import { DataTableService } from '../../core/services/data-table.service';
import {
  AuditLogDetail, AuditLogFilter,
  AuditLogMeta, AuditLogSummary
} from '../../core/models/audit-log.model';
import type { Api } from 'datatables.net';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './audit-log.component.html',
  styleUrls: ['./audit-log.component.scss']
})
export class AuditLogComponent implements OnInit, OnDestroy {

  @ViewChild('auditTable') tableRef?: ElementRef<HTMLTableElement>;

  // ── Data ───────────────────────────────────────────────────────────────
  logs        = signal<AuditLogSummary[]>([]);
  meta        = signal<AuditLogMeta>({ entities: [], actionsByEntity: {} });

  // ── Filters ────────────────────────────────────────────────────────────
  filterUsername   = signal('');
  filterEntity     = signal('');
  filterAction     = signal('');
  filterDateFrom   = signal(this.todayStr());
  filterDateTo     = signal(this.todayStr());

  // ── UI state ───────────────────────────────────────────────────────────
  loading     = signal(true);
  error       = signal('');
  renderTable = signal(false);

  // ── Detail modal ───────────────────────────────────────────────────────
  selectedLog  = signal<AuditLogDetail | null>(null);
  detailLoading = signal(false);
  showModal     = signal(false);

  private dtApi: Api | null = null;

  constructor(
    private auditSvc: AuditLogService,
    public  auth: AuthService,
    private dtSvc: DataTableService
  ) {}

  ngOnInit(): void {
    this.auditSvc.getMeta().subscribe({
      next: m => this.meta.set(m),
      error: () => {}
    });
    this.fetchLogs();
  }

  ngOnDestroy(): void { this.destroyTable(); }

  // ── Role helpers ───────────────────────────────────────────────────────
  get isAdmin()    { return this.auth.currentUser()?.role === 'Admin'; }
  get isSalesRep() { return this.auth.currentUser()?.role === 'SalesRepresentative'; }

  // ── Dependent action dropdown ─────────────────────────────────────────
  get actionsForEntity(): string[] {
    const entity = this.filterEntity();
    if (!entity) return [];
    return this.meta().actionsByEntity[entity] ?? [];
  }

  onEntityChange(): void {
    this.filterAction.set('');
  }

  // ── Fetch ──────────────────────────────────────────────────────────────
  fetchLogs(): void {
    this.loading.set(true);
    this.error.set('');
    this.destroyTable();
    this.renderTable.set(false);

    const filter: AuditLogFilter = {
      dateFrom: this.filterDateFrom() || undefined,
      dateTo:   this.filterDateTo()   || undefined
    };
    if (this.filterUsername().trim())  filter.username   = this.filterUsername().trim();
    if (this.filterEntity())           filter.entityName = this.filterEntity();
    if (this.filterAction())           filter.action     = this.filterAction();

    this.auditSvc.getLogs(filter).subscribe({
      next: logs => {
        this.logs.set(logs);
        this.loading.set(false);
        this.mountTable();
      },
      error: () => {
        this.error.set('Failed to load audit logs.');
        this.loading.set(false);
      }
    });
  }

  applyFilters(): void { this.fetchLogs(); }

  resetFilters(): void {
    this.filterUsername.set('');
    this.filterEntity.set('');
    this.filterAction.set('');
    this.filterDateFrom.set(this.todayStr());
    this.filterDateTo.set(this.todayStr());
    this.fetchLogs();
  }

  // ── Detail modal ───────────────────────────────────────────────────────
  viewDetail(id: number): void {
    this.showModal.set(true);
    this.selectedLog.set(null);
    this.detailLoading.set(true);
    this.auditSvc.getById(id).subscribe({
      next: d  => { this.selectedLog.set(d); this.detailLoading.set(false); },
      error: () => { this.detailLoading.set(false); }
    });
  }

  closeModal(): void {
    this.showModal.set(false);
    this.selectedLog.set(null);
  }

  /** Pretty-print a JSON string; return as-is if not valid JSON. */
  prettyJson(raw: string | null | undefined): string {
    if (!raw) return '—';
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────
  private todayStr(): string {
    return new Date().toISOString().slice(0, 10);
  }

  actionBadgeClass(action: string | null): string {
    switch (action?.toLowerCase()) {
      case 'create':  return 'badge--create';
      case 'update':  return 'badge--update';
      case 'delete':  return 'badge--delete';
      case 'approve': return 'badge--approve';
      case 'reject':  return 'badge--reject';
      default:        return 'badge--default';
    }
  }

  // ── DataTable lifecycle ────────────────────────────────────────────────
  private mountTable(): void {
    if (this.loading() || this.logs().length === 0) {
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
    if (!table || this.logs().length === 0) return;
    this.destroyTable();
    this.dtApi = this.dtSvc.init(table, {
      pageLength: 25,
      order: [[3, 'desc']],    // Timestamp (col 3 after Entity ID removed)
      nonSortable: [5, 6],     // Values, Actions cols
      nonSearchable: [5, 6]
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
