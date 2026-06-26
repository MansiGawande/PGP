import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuditLogDetail, AuditLogFilter, AuditLogMeta, AuditLogSummary } from '../models/audit-log.model';

@Injectable({ providedIn: 'root' })
export class AuditLogService {

  private readonly base = `${environment.apiUrl}/audit-logs`;

  constructor(private http: HttpClient) {}

  getLogs(filter: AuditLogFilter) {
    let params = new HttpParams();
    if (filter.username)   params = params.set('username',   filter.username);
    if (filter.entityName) params = params.set('entityName', filter.entityName);
    if (filter.action)     params = params.set('action',     filter.action);
    if (filter.dateFrom)   params = params.set('dateFrom',   filter.dateFrom);
    if (filter.dateTo)     params = params.set('dateTo',     filter.dateTo);

    return this.http.get<AuditLogSummary[]>(this.base, { params });
  }

  getMeta() {
    return this.http.get<AuditLogMeta>(`${this.base}/meta`);
  }

  getById(id: number) {
    return this.http.get<AuditLogDetail>(`${this.base}/${id}`);
  }
}
