import { Routes } from '@angular/router';
import { PharmacistLayout } from '../layouts/pharmacist-layout/pharmacist-layout';
import { Dashboard } from './dashboard/dashboard';
import { Medicines } from './medicines/medicines';
import { Categories } from './categories/categories';
import { Suppliers } from './suppliers/suppliers';
import { Inventory } from './inventory/inventory';
import { StockMovements } from './stock-movements/stock-movements';
import { Prescriptions } from './prescriptions/prescriptions';
import { MedicineBilling } from './medicine-billing/medicine-billing';
import { MedicinePayments } from './medicine-payments/medicine-payments';
import { authGuard,roleGuard } from '../core/guards/auth-guard';

export const PHARMACIST_ROUTES: Routes = [
  {
    path: '',
    component: PharmacistLayout,
    canActivate:[authGuard,roleGuard],
    data: {role:'pharmacist'},
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'medicines', component: Medicines },
      { path: 'categories', component: Categories },
      { path: 'suppliers', component: Suppliers },
      { path: 'inventory', component: Inventory },
      { path: 'stock-movements', component: StockMovements },
      { path: 'prescriptions', component: Prescriptions },
      { path: 'medicine-billing', component: MedicineBilling },
      { path: 'medicine-payments', component: MedicinePayments }
    ]
  }
];
