import {
  Component, OnInit, OnDestroy,
  signal, ViewChild, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApprovalService } from '../../../core/services/approval.service';
import { PendingApproval } from '../../../core/models/approval.model';
import { DataTableService } from '../../../core/services/data-table.service';
import type { Api } from 'datatables.net';

@Component({
  selector: 'app-pending-approvals',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './pending-approvals.component.html',
  styleUrls: ['./pending-approvals.component.scss']
})
export class PendingApprovalsComponent implements OnInit, OnDestroy {
  @ViewChild('approvalsTable') tableRef?: ElementRef<HTMLTableElement>;

  approvals        = signal<PendingApproval[]>([]);
  loading          = signal(true);
  error            = signal('');
  renderTable      = signal(false);
  tableInstanceKey = signal(0);

  private dtApi: Api | null = null;

  constructor(
    private approvalSvc: ApprovalService,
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
    this.error.set('');
    this.destroyTable();
    this.renderTable.set(false);

    this.approvalSvc.getMyPending().subscribe({
      next: list => {
        this.approvalSvc.pendingCount.set(list.length);
        this.approvals.set(list);
        this.loading.set(false);
        this.mountTable();
      },
      error: () => {
        this.error.set('Failed to load pending approvals.');
        this.loading.set(false);
      }
    });
  }

  private mountTable(): void {
    if (this.approvals().length === 0) {
      this.renderTable.set(false);
      return;
    }

    this.tableInstanceKey.update(k => k + 1);
    this.renderTable.set(false);
    setTimeout(() => {
      this.renderTable.set(true);
      setTimeout(() => this.initTable(), 0);
    }, 0);
  }

  private initTable(): void {
    const table = this.tableRef?.nativeElement;
    if (!table || this.approvals().length === 0) return;

    this.destroyTable();
    this.dtApi = this.dtSvc.init(table, {
      pageLength: 10,
      order: [[3, 'desc']],
      nonSortable: [4],
      nonSearchable: [4]
    });
  }

  private destroyTable(): void {
    if (this.dtApi) {
      try { this.dtApi.destroy(); } catch { /* */ }
      this.dtApi = null;
    }
    this.dtSvc.destroy(this.tableRef?.nativeElement);
  }
}
