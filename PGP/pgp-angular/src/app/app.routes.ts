import { Routes } from '@angular/router';
import { authGuard, adminGuard, salesGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },

  // ── Admin routes ────────────────────────────────────────────
  {
    path: 'admin',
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
      }
    ]
  },

  // ── Sales / Architect routes ─────────────────────────────────
  {
    path: 'sales',
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'proposals', pathMatch: 'full' },
      {
        path: 'proposals',
        loadComponent: () => import('./features/sales/proposals/proposals.component').then(m => m.ProposalsComponent)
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
        loadComponent: () => import('./features/sales/proposals/proposals.component').then(m => m.ProposalsComponent)
      }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
