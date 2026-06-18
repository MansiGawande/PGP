import { Injectable, inject, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { AppNotification } from '../models/notification.model';
import { ApprovalService } from './approval.service';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly approvalSvc = inject(ApprovalService);
  private connection: signalR.HubConnection | null = null;

  /** Latest notification for toast display. */
  toast = signal<AppNotification | null>(null);

  private readonly hubUrl = environment.hubUrl;

  async connect(token: string): Promise<void> {
    if (!token) return;

    if (this.connection?.state === signalR.HubConnectionState.Connected)
      return;

    await this.disconnect();

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        accessTokenFactory: () => token
      })
      .withAutomaticReconnect()
      .build();

    this.connection.on('ReceiveNotification', (payload: AppNotification) => {
      this.toast.set(payload);
      if (payload.type === 'ApprovalTask')
        this.approvalSvc.refreshPendingCount().subscribe();
    });

    try {
      await this.connection.start();
    } catch {
      // Hub may be unavailable during local dev — fail silently.
    }
  }

  async disconnect(): Promise<void> {
    if (!this.connection) return;

    try {
      await this.connection.stop();
    } catch {
      // ignore
    }

    this.connection = null;
  }

  dismissToast(): void {
    this.toast.set(null);
  }
}
