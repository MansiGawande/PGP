export type ApproverRole = 'Admin' | 'Financer' | 'DeliveryManager';

export interface WorkflowStage {
  id?: string;
  name: string;
  description: string;
  orderIndex: number;
  approverRole: ApproverRole;
  approverUserId: string;
  approverFullName?: string;
}

export interface CreateWorkflowRequest {
  name: string;
  description?: string;
  isActive: boolean;
  stages: {
    name: string;
    description: string;
    approverRole: ApproverRole;
    approverUserId: string[];  // backend expects List<string>
    orderIndex: number;
  }[];
}

export interface WorkflowResponse {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  createdByUserId: string;
  createdByFullName: string;
  createdDate: string;
  updatedDate?: string;
  stageCount: number;
  stages?: WorkflowStage[];
}

export interface ApproverCandidate {
  userId: string;
  fullName: string;
  email: string;
  role: ApproverRole;
}

export const APPROVER_ROLES: { value: ApproverRole; label: string }[] = [
  { value: 'Admin',           label: 'Admin' },
  { value: 'Financer',        label: 'Financer' },
  { value: 'DeliveryManager', label: 'Delivery Manager' }
];

export const APPROVER_ROLE_ORDER: Record<ApproverRole, number> = {
  Admin:           0,
  Financer:        1,
  DeliveryManager: 2
};
