export interface AuditLogSummary {
  id:          number;
  userId:      string;
  username:    string | null;
  action:      string | null;
  entityName:  string | null;
  entityId:    string | null;
  details:     string | null;
  timestamp:   string;
  hasOldValues: boolean;
  hasNewValues: boolean;
}

export interface AuditLogDetail extends AuditLogSummary {
  oldValues: string | null;
  newValues: string | null;
}

export interface AuditLogMeta {
  entities:        string[];
  actionsByEntity: Record<string, string[]>;
}

export interface AuditLogFilter {
  username?:   string;
  entityName?: string;
  action?:     string;
  dateFrom?:   string;
  dateTo?:     string;
}
