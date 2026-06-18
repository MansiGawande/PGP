import { Component, OnInit, OnDestroy, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { WorkflowService } from '../../../core/services/workflow.service';
import { WorkflowResponse } from '../../../core/models/workflow.model';
import { DataTableService } from '../../../core/services/data-table.service';
import type { Api } from 'datatables.net';

@Component({
  selector: 'app-workflow-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './workflow-list.component.html',
  styleUrls: ['./workflow-list.component.scss']
})
export class WorkflowListComponent implements OnInit, OnDestroy {
  @ViewChild('workflowTable') tableRef?: ElementRef<HTMLTableElement>;

  workflows    = signal<WorkflowResponse[]>([]);
  loading      = signal(true);
  error        = signal('');
  renderTable  = signal(false);
  tableKey     = signal(0);

  private dtApi: Api | null = null;

  constructor(
    private svc: WorkflowService,
    private dtSvc: DataTableService
  ) {}

  ngOnInit(): void {
    this.svc.getAll().subscribe({
      next: list => {
        this.workflows.set(list);
        this.loading.set(false);
        this.mountTable();
      },
      error: () => {
        this.error.set('Failed to load workflows.');
        this.loading.set(false);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroyTable();
  }

  toggleStatus(w: WorkflowResponse): void {
    this.svc.setStatus(w.id, !w.isActive).subscribe({
      next: () => {
        this.workflows.update(list =>
          list.map(x => x.id === w.id ? { ...x, isActive: !w.isActive } : x)
        );
      }
    });
  }

  private mountTable(): void {
    if (this.workflows().length === 0) {
      this.renderTable.set(false);
      return;
    }
    this.destroyTable();
    this.tableKey.update(k => k + 1);
    this.renderTable.set(false);
    setTimeout(() => {
      this.renderTable.set(true);
      setTimeout(() => this.initTable(), 0);
    }, 0);
  }

  private initTable(): void {
    const table = this.tableRef?.nativeElement;
    if (!table) return;
    this.destroyTable();
    this.dtApi = this.dtSvc.init(table, {
      pageLength: 10,
      order: [[3, 'desc']],
      nonSortable: [5],
      nonSearchable: [5]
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
