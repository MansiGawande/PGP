import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ApprovalService } from '../../core/services/approval.service';
import { AppNotification } from '../../core/models/notification.model';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
  roles?: string[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app-shell.component.html',
  styleUrls: ['./app-shell.component.scss']
})
export class AppShellComponent implements OnInit, OnDestroy {
  sidebarOpen = signal(false);
  pageTitle   = signal('Dashboard');

  private readonly titles: Record<string, string> = {
    '/admin/dashboard':     'Dashboard',
    '/admin/users':         'Team Members',
    '/admin/users/create':  'Add Team Member',
    '/admin/profile':          'My Profile',
    '/admin/workflows':        'Approval Workflows',
    '/admin/workflows/create': 'Create Workflow',
    '/admin/rate-cards':       'Rate Card Management',
    '/admin/audit-log':        'Audit Log',
    '/sales/audit-log':        'My Activity Log',
    '/sales/proposals':     'Proposals',
    '/sales/approvals':     'My Pending Approvals',
    '/sales/approvals/review': 'Review Proposal',
    '/sales/intake':        'New Intake',
    '/sales/profile':       'My Profile'
  };

  constructor(
    public auth: AuthService,
    public notifications: NotificationService,
    public approvalSvc: ApprovalService,
    private router: Router
  ) {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.updateTitle();
      this.sidebarOpen.set(false);
      if (this.canSeeApprovalTasks())
        this.approvalSvc.refreshPendingCount().subscribe();
    });
    this.updateTitle();
  }

  ngOnInit(): void {
    const token = this.auth.getToken();
    if (token)
      void this.notifications.connect(token);

    if (this.canSeeApprovalTasks())
      this.approvalSvc.refreshPendingCount().subscribe();
  }

  ngOnDestroy(): void {
    void this.notifications.disconnect();
  }

  get role()        { return this.auth.currentUser()?.role ?? ''; }
  get isAdmin()     { return this.role === 'Admin'; }
  get isSalesRep()  { return this.role === 'SalesRepresentative'; }
  get isArchitect() { return this.role === 'SolutionArchitect'; }
  get isFinancer()  { return this.role === 'Financer'; }
  get isDelivery()  { return this.role === 'DeliveryManager'; }

  get profileRoute(): string {
    return this.isAdmin ? '/admin/profile' : '/sales/profile';
  }

  get homeRoute(): string {
    if (this.isAdmin) return '/admin/dashboard';
    if (this.isFinancer || this.isDelivery) return '/sales/approvals';
    return '/sales/proposals';
  }

  get navItems(): NavItem[] {
    if (this.isAdmin) {
      return [
        { label: 'Dashboard',      route: '/admin/dashboard',    icon: 'dashboard', exact: true },
        { label: 'Team Members',   route: '/admin/users',        icon: 'users' },
        { label: 'Add Member',     route: '/admin/users/create', icon: 'user-plus' },
        { label: 'Workflows',      route: '/admin/workflows',    icon: 'workflow' },
        { label: 'Rate Cards',     route: '/admin/rate-cards',   icon: 'rate-card' },
        { label: 'Audit Log',      route: '/admin/audit-log',    icon: 'audit-log' },
        { label: 'All Proposals',  route: '/sales/proposals',    icon: 'proposals' },
        { label: 'Approval Tasks', route: '/sales/approvals',    icon: 'workflow' },
        { label: 'My Profile',     route: '/admin/profile',      icon: 'profile', exact: true }
      ];
    }
    if (this.isSalesRep) {
      return [
        { label: 'My Proposals', route: '/sales/proposals',  icon: 'proposals', exact: true },
        { label: 'New Intake',   route: '/sales/intake',     icon: 'plus', exact: true },
        { label: 'My Activity',  route: '/sales/audit-log',  icon: 'audit-log' },
        { label: 'My Profile',   route: '/sales/profile',    icon: 'profile', exact: true }
      ];
    }
    if (this.isFinancer || this.isDelivery) {
      return [
        { label: 'Approval Tasks', route: '/sales/approvals', icon: 'workflow', exact: true },
        { label: 'My Profile',     route: '/sales/profile',   icon: 'profile', exact: true }
      ];
    }
    return [
      { label: 'All Proposals', route: '/sales/proposals', icon: 'proposals', exact: true },
      { label: 'My Activity',   route: '/sales/audit-log', icon: 'audit-log' },
      { label: 'My Profile',    route: '/sales/profile',   icon: 'profile', exact: true }
    ];
  }

  get roleLabel(): string {
    if (this.isAdmin)     return 'Administrator';
    if (this.isSalesRep)  return 'Sales Representative';
    if (this.isArchitect) return 'Solution Architect';
    if (this.isFinancer)  return 'Financer';
    if (this.isDelivery)  return 'Delivery Manager';
    return 'User';
  }

  get roleBadgeClass(): string {
    if (this.isAdmin)     return 'role-badge--admin';
    if (this.isSalesRep)  return 'role-badge--sales';
    if (this.isArchitect) return 'role-badge--architect';
    if (this.isFinancer)  return 'role-badge--financer';
    if (this.isDelivery)  return 'role-badge--delivery';
    return '';
  }

  toggleSidebar(): void { this.sidebarOpen.update(v => !v); }

  logout(): void {
    void this.notifications.disconnect();
    this.auth.logout();
  }

  dismissNotification(): void {
    this.notifications.dismissToast();
  }

  openNotification(n: AppNotification): void {
    this.notifications.dismissToast();
    if (n.type === 'ApprovalTask' && n.queryId)
      this.router.navigate(['/sales/approvals/review', n.queryId]);
    else if (n.type === 'ApprovalComplete' || n.type === 'ApprovalRejected')
      this.router.navigate(['/sales/proposals', n.queryId]);
    else
      this.router.navigate(['/sales/approvals']);
  }

  canSeeApprovalTasks(): boolean {
    return this.isAdmin || this.isFinancer || this.isDelivery;
  }

  showApprovalBadge(item: NavItem): boolean {
    return item.route === '/sales/approvals' && this.approvalSvc.pendingCount() > 0;
  }

  approvalBadgeCount(): number {
    return this.approvalSvc.pendingCount();
  }

  private updateTitle(): void {
    const url = this.router.url.split('?')[0];
    if (url.startsWith('/sales/approvals/review/')) {
      this.pageTitle.set('Review Proposal');
      return;
    }
    if (url.startsWith('/sales/proposals/') && url !== '/sales/proposals') {
      this.pageTitle.set('Proposal Detail');
      return;
    }
    if (url.startsWith('/sales/intake/')) {
      this.pageTitle.set('Edit Intake');
      return;
    }
    if (url.startsWith('/admin/workflows/edit/')) {
      this.pageTitle.set('Edit Workflow');
      return;
    }
    this.pageTitle.set(this.titles[url] ?? 'PGP');
  }
}
