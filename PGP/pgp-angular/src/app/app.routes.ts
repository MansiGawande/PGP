import { Routes } from '@angular/router';
import { authGuard, adminGuard, salesGuard } from './core/guards/auth.guard';
import { AppShellComponent } from './shared/layout/app-shell.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },

  // ── Admin routes ────────────────────────────────────────────
  {
    path: 'admin',
    component: AppShellComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'users',
        loadComponent: () => import('./features/admin/user-list/user-list.component').then(m => m.UserListComponent)
      },
      {
        path: 'users/create',
        loadComponent: () => import('./features/admin/create-user/create-user.component').then(m => m.CreateUserComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent)
      },
      {
        path: 'workflows',
        loadComponent: () => import('./features/admin/workflow-list/workflow-list.component').then(m => m.WorkflowListComponent)
      },
      {
        path: 'workflows/create',
        loadComponent: () => import('./features/admin/create-workflow/create-workflow.component').then(m => m.CreateWorkflowComponent)
      },
      {
        path: 'workflows/edit/:id',
        loadComponent: () => import('./features/admin/create-workflow/create-workflow.component').then(m => m.CreateWorkflowComponent)
      },
      {
        path: 'rate-cards',
        loadComponent: () => import('./features/admin/rate-cards/rate-cards.component').then(m => m.RateCardsComponent)
      },
      {
        path: 'audit-log',
        loadComponent: () => import('./features/audit-log/audit-log.component').then(m => m.AuditLogComponent)
      }
    ]
  },

  // ── Sales / Architect routes ─────────────────────────────────
  {
    path: 'sales',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'proposals', pathMatch: 'full' },
      {
        path: 'proposals',
        loadComponent: () => import('./features/sales/proposals/proposals.component').then(m => m.ProposalsComponent)
      },
      {
        path: 'approvals',
        loadComponent: () => import('./features/sales/pending-approvals/pending-approvals.component').then(m => m.PendingApprovalsComponent)
      },
      {
        path: 'approvals/review/:actionId',
        loadComponent: () => import('./features/sales/approval-review/approval-review.component').then(m => m.ApprovalReviewComponent)
      },
      {
        path: 'intake',
        canActivate: [salesGuard],
        loadComponent: () => import('./features/sales/intake/intake-form.component').then(m => m.IntakeFormComponent)
      },
      {
        path: 'intake/:id',
        canActivate: [salesGuard],
        loadComponent: () => import('./features/sales/intake/intake-form.component').then(m => m.IntakeFormComponent)
      },
      {
        path: 'proposals/:id',
        loadComponent: () => import('./features/sales/proposal-detail/proposal-detail.component').then(m => m.ProposalDetailComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent)
      },
      {
        path: 'audit-log',
        loadComponent: () => import('./features/audit-log/audit-log.component').then(m => m.AuditLogComponent)
      }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
