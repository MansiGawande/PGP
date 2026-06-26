import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  CreateProposalRequest, GenerationResult,
  ProposalDocument, ProposalResponse,
  ProposalVersion, RateCardEntry, TimelineRuleEntry,
  UpdateSectionPayload
} from '../models/proposal.model';

@Injectable({ providedIn: 'root' })
export class ProposalService {
  private readonly apiUrl = `${environment.apiUrl}/proposalrequests`;

  constructor(private http: HttpClient) {}

  create(payload: CreateProposalRequest) {
    return this.http.post<ProposalResponse>(this.apiUrl, payload);
  }

  updateDraft(id: number, payload: CreateProposalRequest) {
    return this.http.patch<ProposalResponse>(`${this.apiUrl}/${id}`, payload);
  }

  /** Returns the sales rep's most recent saved draft, or 404 if none. */
  getMyDraft() {
    return this.http.get<ProposalResponse>(`${this.apiUrl}/my/draft`);
  }

  /** Permanently deletes the user's draft proposal. */
  deleteDraft(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}/draft`);
  }

  getMyProposals() {
    return this.http.get<ProposalResponse[]>(`${this.apiUrl}/my`);
  }

  getAllProposals() {
    return this.http.get<ProposalResponse[]>(`${this.apiUrl}/getAll`);
  }

  getById(id: number) {
    return this.http.get<ProposalResponse>(`${this.apiUrl}/${id}`);
  }

  uploadDocument(proposalId: number, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ProposalDocument>(`${environment.apiUrl}/proposal-requests/${proposalId}/documents`, form);
  }

  getDocuments(proposalId: number) {
    return this.http.get<ProposalDocument[]>(`${environment.apiUrl}/proposal-requests/${proposalId}/documents`);
  }

  deleteDocument(proposalId: number, docId: number) {
    return this.http.delete<void>(`${environment.apiUrl}/proposal-requests/${proposalId}/documents/${docId}`);
  }

  /** Trigger Semantic Kernel requirement analysis for a proposal. */
  generateRequirementAnalysis(proposalId: number) {
    return this.http.post<GenerationResult>(
      `${environment.apiUrl}/proposals/${proposalId}/generate`, {}
    );
  }

  /** Get the latest generation result (or 404 if none yet). */
  getGenerationResult(proposalId: number) {
    return this.http.get<GenerationResult>(
      `${environment.apiUrl}/proposals/${proposalId}/generation-result`
    );
  }

  /** Full history of runs for a proposal. */
  getGenerationHistory(proposalId: number) {
    return this.http.get<GenerationResult[]>(
      `${environment.apiUrl}/proposals/${proposalId}/generation-history`
    );
  }

  // ── Final Proposal (FR-07…FR-14) ──────────────────────────────────────────

  generateFinalProposal(proposalId: number) {
    return this.http.post<ProposalVersion>(
      `${environment.apiUrl}/proposals/${proposalId}/generate-final`, {}
    );
  }

  regenerateSection(proposalId: number, section: string) {
    return this.http.post<ProposalVersion>(
      `${environment.apiUrl}/proposals/${proposalId}/regenerate-section`,
      { section }
    );
  }

  /** FR-18: Manual section edit (Admin / Solution Architect). */
  editSection(proposalId: number, payload: UpdateSectionPayload) {
    return this.http.patch<ProposalVersion>(
      `${environment.apiUrl}/proposals/${proposalId}/edit-section`,
      {
        section:      payload.section,
        text:         payload.text,
        items:        payload.items,
        deliverables: payload.deliverables
      }
    );
  }

  getVersions(proposalId: number) {
    return this.http.get<ProposalVersion[]>(
      `${environment.apiUrl}/proposals/${proposalId}/versions`
    );
  }

  getLatestVersion(proposalId: number) {
    return this.http.get<ProposalVersion>(
      `${environment.apiUrl}/proposals/${proposalId}/versions/latest`
    );
  }

  getRateCards() {
    return this.http.get<RateCardEntry[]>(`${environment.apiUrl}/rate-cards`);
  }

  createRateCard(roleName: string, monthlyRate: number) {
    return this.http.post<RateCardEntry>(`${environment.apiUrl}/rate-cards`, { roleName, monthlyRate });
  }

  updateRateCard(roleId: number, monthlyRate: number) {
    return this.http.patch<{ roleId: number; monthlyRate: number }>(
      `${environment.apiUrl}/rate-cards/${roleId}`, monthlyRate
    );
  }

  deleteRateCard(roleId: number) {
    return this.http.delete<void>(`${environment.apiUrl}/rate-cards/${roleId}`);
  }

  getTimelineRules() {
    return this.http.get<TimelineRuleEntry[]>(`${environment.apiUrl}/timeline-rules`);
  }
}
