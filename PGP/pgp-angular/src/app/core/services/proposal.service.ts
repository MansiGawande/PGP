import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CreateProposalRequest, ProposalResponse } from '../models/proposal.model';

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

  getMyProposals() {
    return this.http.get<ProposalResponse[]>(`${this.apiUrl}/my`);
  }

  getAllProposals() {
    return this.http.get<ProposalResponse[]>(this.apiUrl);
  }

  getById(id: number) {
    return this.http.get<ProposalResponse>(`${this.apiUrl}/${id}`);
  }

  uploadDocument(proposalId: number, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<any>(`${environment.apiUrl}/proposal-requests/${proposalId}/documents`, form);
  }
}
