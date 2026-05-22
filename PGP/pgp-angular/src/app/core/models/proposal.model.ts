export type ProposalStatus = 'Draft' | 'Pending' | 'InReview' | 'Approved' | 'Rejected';

export interface CreateProposalRequest {
  isDraft: boolean;
  projectTitle: string;
  clientCompanyName?: string;
  clientContactName?: string;
  clientEmail?: string;
  projectType?: string;
  industry?: string;
  budgetRange?: number;
  timelineExpectation?: string;
  keyDeliverables?: string;
  techPreferences?: string;
  projectDescription?: string;
  additionalNotes?: string;
  industryVertical?: string;
  serviceLine?: string;
  geography?: string;
}

export interface ProposalResponse {
  id: number;
  projectTitle: string;
  clientCompanyName: string;
  clientContactName: string;
  clientEmail: string;
  projectType?: string;
  industry?: string;
  budgetRange?: number;
  timelineExpectation?: string;
  keyDeliverables?: string;
  techPreferences?: string;
  projectDescription?: string;
  additionalNotes?: string;
  industryVertical?: string;
  serviceLine?: string;
  geography?: string;
  status: ProposalStatus;
  isDraft: boolean;
  createdAt: string;
  createdByFullName: string;
  createdByUserId: string;
  documentCount: number;
}

export const PROJECT_TYPES = [
  'Fixed-Price', 'Time & Material', 'Retainer',
  'POC / Prototype', 'Managed Services', 'Staff Augmentation', 'Other'
];

export const INDUSTRIES = [
  'Healthcare', 'Finance & Banking', 'Retail & E-Commerce',
  'Manufacturing', 'Technology', 'Education', 'Government',
  'Logistics & Supply Chain', 'Media & Entertainment', 'Real Estate', 'Other'
];

export const TIMELINES = [
  '< 1 Month', '1–3 Months', '3–6 Months', '6–12 Months', '> 12 Months', 'To be defined'
];

export const INDUSTRY_VERTICALS = [
  'Enterprise', 'SMB', 'Startup', 'Government', 'Non-Profit'
];

export const SERVICE_LINES = [
  'Software Development', 'Cloud & Infrastructure', 'Data & Analytics',
  'AI / ML', 'Cybersecurity', 'Digital Transformation', 'Consulting'
];

export const GEOGRAPHIES = [
  'North America', 'Europe', 'Asia Pacific', 'Middle East & Africa',
  'South Asia', 'Latin America', 'Global'
];
