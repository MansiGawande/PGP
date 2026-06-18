import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  ApproverCandidate, ApproverRole, CreateWorkflowRequest, WorkflowResponse
} from '../models/workflow.model';

@Injectable({ providedIn: 'root' })
export class WorkflowService {
  private readonly apiUrl = `${environment.apiUrl}/workflow`;

  constructor(private http: HttpClient) {}

  getAll() {
    return this.http.get<WorkflowResponse[]>(this.apiUrl);
  }

  getById(id: string) {
    return this.http.get<WorkflowResponse>(`${this.apiUrl}/${id}`);
  }

  create(payload: CreateWorkflowRequest) {
    return this.http.post<WorkflowResponse>(this.apiUrl, payload);
  }

  update(id: string, payload: CreateWorkflowRequest) {
    return this.http.put<WorkflowResponse>(`${this.apiUrl}/${id}`, payload);
  }

  setStatus(id: string, isActive: boolean) {
    return this.http.patch(`${this.apiUrl}/${id}/status`, { isActive });
  }

  getApprovers(role?: ApproverRole) {
    const params = role ? `?role=${role}` : '';
    return this.http.get<ApproverCandidate[]>(`${this.apiUrl}/approvers${params}`);
  }
}
