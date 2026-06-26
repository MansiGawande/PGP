import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ProposalVersion } from '../models/proposal.model';
import {
  ActiveWorkflowOption,
  ApprovalDecisionRequest,
  ApprovalReviewDetail,
  PendingApproval,
  SubmitProposalApprovalRequest
} from '../models/approval.model';

@Injectable({ providedIn: 'root' }) // Injectable so that inject somewhere else with its dependencies create 1 singleton instance of the whole app
export class ApprovalService {
  private readonly http   = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/approval`;

  /** Live count of pending approval tasks for the current approver (stage 1, 2, …). */
  pendingCount = signal(0);

  refreshPendingCount() {
    return this.http.get<{ count: number }>(`${this.apiUrl}/my-pending/count`).pipe(
      tap(res => this.pendingCount.set(res.count))
    );
  }

  getActiveWorkflows() {
    return this.http.get<ActiveWorkflowOption[]>(`${this.apiUrl}/workflows`);
  }

  submitToWorkflow(payload: SubmitProposalApprovalRequest) {
    return this.http.post<{ message: string }>(`${this.apiUrl}/submit`, payload);
  }

  getMyPending() {
    return this.http.get<PendingApproval[]>(`${this.apiUrl}/my-pending`);
  }

  getReviewDetail(actionId: string) {
    return this.http.get<ApprovalReviewDetail>(`${this.apiUrl}/${actionId}`);
  }

  getReviewProposal(actionId: string) {
    return this.http.get<ProposalVersion>(`${this.apiUrl}/${actionId}/proposal`);
  }

  submitDecision(actionId: string, payload: ApprovalDecisionRequest) {
    return this.http.post<{ message: string }>(`${this.apiUrl}/${actionId}/decide`, payload);
  }
}
