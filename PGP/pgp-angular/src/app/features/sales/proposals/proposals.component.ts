import {
  Component, OnInit, OnDestroy,
  signal, ViewChild, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { ProposalService } from '../../../core/services/proposal.service';
import { ApprovalService } from '../../../core/services/approval.service';
import { ProposalResponse } from '../../../core/models/proposal.model';
import { ActiveWorkflowOption } from '../../../core/models/approval.model';
import { AuthService } from '../../../core/services/auth.service';
import { DataTableService } from '../../../core/services/data-table.service';
import type { Api } from 'datatables.net';

@Component({
  selector: 'app-proposals',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './proposals.component.html',
  styleUrls: ['./proposals.component.scss']
})
export class ProposalsComponent implements OnInit, OnDestroy {
  @ViewChild('proposalsTable') tableRef?: ElementRef<HTMLTableElement>;

  proposals = signal<ProposalResponse[]>([]);
  loading   = signal(true);
  error     = signal('');
  filter    = signal<string>('all');

  /** Remount table DOM when tab/filter changes so DataTables starts fresh. */
  renderTable      = signal(false);
  tableInstanceKey = signal(0);

  sendModalOpen       = signal(false);
  sendTarget          = signal<ProposalResponse | null>(null);
  workflows           = signal<ActiveWorkflowOption[]>([]);
  workflowsLoading    = signal(false);
  selectedWorkflowId  = signal('');
  sendComment         = signal('');
  sending             = signal(false);
  sendError           = signal('');

  private dtApi: Api | null = null;

  get isAdmin()      { return this.auth.currentUser()?.role === 'Admin'; }
  get isSalesRep()   { return this.auth.currentUser()?.role === 'SalesRepresentative'; }
  get isArchitect()  { return this.auth.currentUser()?.role === 'SolutionArchitect'; }
  get canSendProposal() { return this.isAdmin || this.isArchitect || this.isSalesRep; }

  private readonly backendOrigin = environment.apiUrl.replace('/api', '');
  docDownloadUrl(fileUrl: string): string {
    if (!fileUrl) return '#';
    return fileUrl.startsWith('http') ? fileUrl : `${this.backendOrigin}${fileUrl}`;
  }

  get pageTitle(): string {
    if (this.isSalesRep)  return 'My Proposals';
    if (this.isArchitect) return 'All Proposals';
    return 'All Proposals';
  }

  get filtered(): ProposalResponse[] {
    const f = this.filter();
    return f === 'all'
      ? this.proposals()
      : this.proposals().filter(p => p.status === f);
  }

  constructor(
    public auth: AuthService,
    private proposalSvc: ProposalService,
    private approvalSvc: ApprovalService,
    private dtSvc: DataTableService
  ) {}

  ngOnInit(): void {
    const obs$ = (this.isAdmin || this.isArchitect)
      ? this.proposalSvc.getAllProposals()
      : this.proposalSvc.getMyProposals();

    obs$.subscribe({
      next: list => {
        this.proposals.set(list);
        this.loading.set(false);
        this.mountTable();
      },
      error: () => {
        this.error.set('Failed to load proposals.');
        this.loading.set(false);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroyTable();
  }

  setFilter(f: string): void {
    if (f === this.filter()) return;

    this.destroyTable();
    this.renderTable.set(false);
    this.filter.set(f);

    if (this.filtered.length > 0) {
      this.tableInstanceKey.update(k => k + 1);
      this.mountTable();
    }
  }

  countByStatus(status: string): number {
    return this.proposals().filter(p => p.status === status).length;
  }

  canSend(p: ProposalResponse): boolean {
    return this.canSendProposal && !p.isDraft && !p.inApprovalWorkflow;
  }

  isInWorkflow(p: ProposalResponse): boolean {
    return !!p.inApprovalWorkflow;
  }

  statusLabel(s: string): string {
    const map: Record<string, string> = {
      InReview:  'In Review',
      Pending:   'Pending',
      Draft:     'Draft',
      Generated: 'Generated',
      Approved:  'Approved',
      Rejected:  'Rejected',
    };
    return map[s] ?? s;
  }

  openSendModal(p: ProposalResponse): void {
    this.sendTarget.set(p);
    this.selectedWorkflowId.set('');
    this.sendComment.set('');
    this.sendError.set('');
    this.sendModalOpen.set(true);
    this.workflowsLoading.set(true);

    this.approvalSvc.getActiveWorkflows().subscribe({
      next: list => {
        this.workflows.set(list);
        this.workflowsLoading.set(false);
      },
      error: () => {
        this.sendError.set('Failed to load workflows.');
        this.workflowsLoading.set(false);
      }
    });
  }

  closeSendModal(): void {
    if (this.sending()) return;
    this.sendModalOpen.set(false);
    this.sendTarget.set(null);
  }

  confirmSend(): void {
    const target = this.sendTarget();
    const workflowId = this.selectedWorkflowId();
    if (!target || !workflowId) {
      this.sendError.set('Please select a workflow.');
      return;
    }

    this.sending.set(true);
    this.sendError.set('');

    this.approvalSvc.submitToWorkflow({
      proposalId: target.id,
      workflowId,
      comment: this.sendComment().trim() || undefined
    }).subscribe({
      next: () => {
        this.proposals.update(list =>
          list.map(p => p.id === target.id
            ? { ...p, inApprovalWorkflow: true, status: 'InReview' as const }
            : p)
        );
        this.sending.set(false);
        this.sendModalOpen.set(false);
        this.sendTarget.set(null);
        this.destroyTable();
        this.mountTable();
      },
      error: (e) => {
        this.sendError.set(e.error?.message ?? 'Failed to send proposal.');
        this.sending.set(false);
      }
    });
  }

  /** Unmount → remount table, then init DataTables after Angular paints rows. */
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
      order: [[5, 'desc']],
      nonSortable: [6],
      nonSearchable: [6]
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
