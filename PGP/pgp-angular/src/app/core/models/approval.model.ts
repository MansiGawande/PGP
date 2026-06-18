export interface ActiveWorkflowOption {
  id: string;
  name: string;
  stageCount: number;
}

export interface SubmitProposalApprovalRequest {
  proposalId: number;
  workflowId: string;
  comment?: string;
}

export interface PendingApproval {
  approvalActionId: string;
  proposalId: number;
  proposalName: string;
  workflowName: string;
  currentStage: string;
  startedDate: string;
  comment?: string;
}

export interface ReviewSection {
  id: number;
  sectionName: string;
  displayLabel: string;
  displayOrder: number;
}

export interface ApprovalReviewDetail {
  approvalActionId: string;
  proposalId: number;
  proposalName: string;
  workflowName: string;
  currentStage: string;
  submissionComment?: string;
  proposalVersionId?: number;
  versionNumber?: number;
  sections: ReviewSection[];
}

export type ApprovalDecisionType = 'Approve' | 'Reject';

export interface SectionCommentRequest {
  sectionId: number;
  comment?: string | null;
}

export interface ApprovalDecisionRequest {
  comment: string;
  decision: ApprovalDecisionType;
  sectionComments?: SectionCommentRequest[];
}
