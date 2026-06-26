export type ProposalStatus = 'Draft' | 'Pending' | 'InReview' | 'Approved' | 'Rejected' | 'Generated';

export interface AiAnalysis {
  keyRequirements: string[];
  technicalRequirements: string[];
  projectScope: string;
  potentialRisks: string[];
  recommendedTechnologies: string[];
  complexityLevel: string;
  estimatedTimeline: string;
  summary: string;
}

export interface ProposalDocument {
  id: number;
  proposalRequestId: number;
  fileName: string;
  fileType: string;
  fileUrl: string;
  extractedText?: string;
  analysisStatus: string;
  aiAnalysis?: AiAnalysis;
  uploadedById: string;
  uploadedAt: string;
}

// ── Proposal Generation (Requirement Analysis) ────────────────────────────────

export interface ModuleItem      { name: string; description: string; }
export interface IntegrationItem { system: string; type: string; description: string; }
export interface RiskItem        { title: string; impact: string; mitigation: string; }
export interface TeamMember      { role: string; count: number; allocation: string; }
export interface PhaseItem       { phase: string; weeks: number; }

export interface TechStack {
  frontend: string[];
  backend:  string[];
  database: string[];
  cloud:    string[];
  devOps:   string[];
}

export interface EffortEstimate {
  totalWeeks: number;
  phases:     PhaseItem[];
}

export interface RequirementAnalysis {
  projectComplexity:       string;
  complexityJustification: string;
  executiveSummary:        string;
  requiredModules:         ModuleItem[];
  integrations:            IntegrationItem[];
  technologyStack:         TechStack;
  risks:                   RiskItem[];
  teamStructure:           TeamMember[];
  estimatedEffort:         EffortEstimate;
  keyAssumptions:          string[];
  proposalReadinessScore:  number;
}

export interface GenerationResult {
  id:                number;
  proposalRequestId: number;
  status:            string;       // Processing | Completed | Failed
  errorMessage?:     string;
  triggeredByUserId: string;
  triggeredAt:       string;
  completedAt?:      string;
  analysis?:         RequirementAnalysis;
  analysisJson?:     string;
}

// ── Pricing Engine types ──────────────────────────────────────────────────────

export interface RoleLineItem {
  role:           string;
  count:          number;
  allocation:     string;
  hoursEach:      number;
  totalHours:     number;
  hourlyRate:     number;   // USD
  totalCost:      number;   // USD
  hourlyRateInr:  number;   // INR
  totalCostInr:   number;   // INR
}

export interface EngagementModel {
  name:              string;
  description:       string;
  totalCost:         number;    // USD
  totalCostInr:      number;    // INR
  monthlyAmount?:    number;    // USD
  monthlyAmountInr?: number;    // INR
  lineItems:         RoleLineItem[];
}

export interface PricingResult {
  baseTotal:        number;   // USD
  baseTotalInr:     number;   // INR
  usdToInrRate:     number;
  lineItems:        RoleLineItem[];
  engagementModels: EngagementModel[];
}

// ── Timeline Engine types ─────────────────────────────────────────────────────

export interface TimelinePhase {
  phase:     string;
  weekStart: number;
  weekEnd:   number;
  duration:  number;
  description: string;
}

export interface TimelineResult {
  totalWeeks: number;
  minWeeks:   number;
  maxWeeks:   number;
  rationale:  string;
  phases:     TimelinePhase[];
}

// ── Final Proposal Document ───────────────────────────────────────────────────

export interface DeliverableItem { name: string; description: string; }
export interface ConfidenceFlag  { section: string; reason: string; }

export interface FinalProposalDocument {
  versionNumber:       number;
  generatedAt:         string;
  regeneratedSection?: string;
  // Narrative (SK)
  executiveSummary:  string;
  problemStatement:  string;
  proposedSolution:  string;
  scopeOfWork:       string[];
  outOfScope:        string[];
  deliverables:      DeliverableItem[];
  assumptions:       string[];
  terms:             string;
  // Structured (engines)
  timeline?:         TimelineResult;
  teamComposition:   { role: string; count: number; allocation: string; }[];
  costEstimate?:     PricingResult;
  // Confidence (FR-12)
  overallConfidenceScore:  number;
  confidencePerSection:    Record<string, number>;
  lowConfidenceFlags:      ConfidenceFlag[];
  /** Section names manually edited by Admin / Solution Architect (FR-19). */
  manuallyEditedSections?: string[];
}

export interface UpdateSectionPayload {
  section: string;
  text?: string;
  items?: string[];
  deliverables?: DeliverableItem[];
}

export interface ProposalVersion {
  id:                number;
  proposalRequestId: number;
  versionNumber:     number;
  status:            string;
  regeneratedSection?: string;
  confidenceScore:   number;
  generatedByUserId: string;
  generatedAt:       string;
  proposal?:         FinalProposalDocument;
  proposalJson?:     string;
}

export interface RateCardEntry {
  id:          number;
  roleName:    string;
  monthlyRate: number;
}

export interface TimelineRuleEntry {
  id:          number;
  projectType: string;
  minWeeks:    number;
  maxWeeks:    number;
}

/** Returns the parsing library name for a given file type extension. */
export function libraryForFileType(fileType: string): string {
  switch (fileType.toUpperCase()) {
    case 'PDF':  return 'PdfPig';
    case 'DOCX': return 'OpenXML SDK';
    case 'TXT':  return '.NET StreamReader';
    default:     return '—';
  }
}

export interface CreateProposalRequest {
  isDraft: boolean;
  projectTitle: string;
  clientCompanyName?: string;
  clientContactName?: string;
  clientEmail?: string;
  projectType?: string;
  industry?: string;
  budgetRange?: string;
  timelineExpectation?: string;
  keyDeliverables?: string;
  techPreferences?: string;
  projectDescription: string;
  additionalNotes?: string;
  industryVertical?: string;
  serviceLine?: string;
  geography?: string;
}

export interface ProposalDocumentSummary {
  id: number;
  fileName: string;
  fileUrl: string;
  fileType: string;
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
  projectDescription: string;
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
  inApprovalWorkflow?: boolean;
  documents: ProposalDocumentSummary[];
}

export const PROJECT_TYPES = [
 'Web Application',
  'Mobile Application',
  'E-Commerce Platform',
  'CRM System',
  'ERP Solution',
  'AI/ML Solution',
  'Cloud Migration',
  'Data Analytics Platform',
  'API Integration',
  'Custom Software',
  'POC / Prototype',
  'Managed Services',
  'Staff Augmentation',
  'SaaS Platform',
  'MVP (Initial startup product)',
  'Other'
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
 'B2B', 'B2C',  'Enterprise', 'SMB', 'Startup', 'Government', 'Non-Profit'
];

export const SERVICE_LINES = [
  'Software Development', 'Cloud & Infrastructure', 'Data & Analytics',
  'AI / ML', 'Cybersecurity', 'Digital Transformation', 'Consulting'
];

export const GEOGRAPHIES = [
  'North America', 'Europe', 'Asia Pacific', 'Middle East & Africa',
  'South Asia', 'Latin America', 'Global'
];
