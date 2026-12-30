
import { Routes } from '@angular/router';

import { AdminLayout } from '../layouts/admin-layout/admin-layout';
import { Dashboard } from './dashboard/dashboard';
import { Staff } from './staff/staff';
import { AuditLogs } from './audit-logs/audit-logs';

import { authGuard, roleGuard } from '../core/guards/auth-guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayout,
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' },
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'staff', component: Staff },
      { path: 'audit-logs', component: AuditLogs }
    ]
  }
];
