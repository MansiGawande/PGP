import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApprovalService } from '../../../core/services/approval.service';
import {
  ApprovalReviewDetail, ApprovalDecisionType, ReviewSection
} from '../../../core/models/approval.model';
import { FinalProposalDocument } from '../../../core/models/proposal.model';
import { FinalProposalPreviewComponent } from './final-proposal-preview.component';

@Component({
  selector: 'app-approval-review',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, FinalProposalPreviewComponent],
  templateUrl: './approval-review.component.html',
  styleUrls: ['./approval-review.component.scss']
})
export class ApprovalReviewComponent implements OnInit {
  private readonly fb    = inject(FormBuilder);
  private readonly svc   = inject(ApprovalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  detail   = signal<ApprovalReviewDetail | null>(null);
  loading  = signal(true);
  saving   = signal(false);
  error    = signal('');
  success  = signal('');

  showProposal      = signal(false);
  proposalLoading   = signal(false);
  proposalError     = signal('');
  finalDoc          = signal<FinalProposalDocument | null>(null);

  form = this.fb.group({
    comment:  ['', [Validators.required, Validators.maxLength(2000)]],
    decision: ['Approve' as ApprovalDecisionType, Validators.required]
  });

  sections     = signal<ReviewSection[]>([]);
  sectionForms = signal<FormGroup[]>([]);

  get f() { return this.form.controls; }

  ngOnInit(): void {
    const actionId = this.route.snapshot.paramMap.get('actionId');
    if (!actionId) {
      this.error.set('Invalid approval task.');
      this.loading.set(false);
      return;
    }

    this.svc.getReviewDetail(actionId).subscribe({
      next: d => {
        this.detail.set(d);
        this.sections.set(d.sections ?? []);
        this.buildSectionForms(d.sections ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Approval task not found or already completed.');
        this.loading.set(false);
      }
    });
  }

  private buildSectionForms(sections: ReviewSection[]): void {
    const groups = sections.map(s =>
      this.fb.group({
        sectionId: [s.id],
        comment:   ['', [Validators.maxLength(2000)]]
      })
    );
    this.sectionForms.set(groups);
  }

  toggleProposal(): void {
    if (this.showProposal()) {
      this.showProposal.set(false);
      return;
    }

    const actionId = this.detail()?.approvalActionId;
    if (!actionId) return;

    if (this.finalDoc()) {
      this.showProposal.set(true);
      return;
    }

    this.proposalLoading.set(true);
    this.proposalError.set('');

    this.svc.getReviewProposal(actionId).subscribe({
      next: v => {
        if (!v.proposal) {
          this.proposalError.set('Proposal content is not available for this version.');
        } else {
          this.finalDoc.set(v.proposal);
          this.showProposal.set(true);
        }
        this.proposalLoading.set(false);
      },
      error: () => {
        this.proposalError.set('Failed to load final proposal.');
        this.proposalLoading.set(false);
      }
    });
  }

  selectDecision(value: ApprovalDecisionType): void {
    this.f['decision'].setValue(value);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const actionId = this.detail()?.approvalActionId;
    if (!actionId) return;

    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    const { comment, decision } = this.form.getRawValue();

    const sectionComments = this.sectionForms().map(g => {
      const v = g.getRawValue();
      return {
        sectionId: v.sectionId as number,
        comment: (v.comment as string)?.trim() || null
      };
    });

    this.svc.submitDecision(actionId, {
      comment: comment!,
      decision: decision as ApprovalDecisionType,
      sectionComments
    }).subscribe({
      next: (res) => {
        this.success.set(res.message);
        this.saving.set(false);
        setTimeout(() => this.router.navigate(['/sales/approvals']), 1200);
      },
      error: (e) => {
        this.error.set(e.error?.message ?? 'Failed to submit decision.');
        this.saving.set(false);
      }
    });
  }
}
