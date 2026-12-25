import { Routes } from '@angular/router';
import { LabTechnicianLayout } from '../layouts/lab-technician-layout/lab-technician-layout';
import { Dashboard } from './dashboard/dashboard';
import { LabTests } from './lab-tests/lab-tests';
import { TestOrders } from './test-orders/test-orders';
import { TestResults } from './test-results/test-results';
import { authGuard,roleGuard } from '../core/guards/auth-guard';

export const LAB_TECHNICIAN_ROUTES: Routes = [
  {
    path: '',
    component: LabTechnicianLayout,
    canActivate:[authGuard,roleGuard],
    data: {role:'lab_technician'},
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'lab-tests', component: LabTests },
      { path: 'test-orders', component: TestOrders },
      { path: 'test-results', component: TestResults }
    ]
  }
];
