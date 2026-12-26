
import { Routes } from '@angular/router';

import { DoctorLayout } from '../layouts/doctor-layout/doctor-layout';

import { Dashboard } from './dashboard/dashboard';
import { Appointments } from './appointments/appointments';
import { Patients } from './patients/patients';
import { Consultations } from './consultations/consultations';
import { ClinicalNotes } from './clinical-notes/clinical-notes';
import { Prescriptions } from './prescriptions/prescriptions';
import { LabOrders } from './lab-orders/lab-orders';
import { LabResults } from './lab-results/lab-results';
import { SurgeryAdvice } from './surgery-advice/surgery-advice';

import { authGuard, roleGuard } from '../core/guards/auth-guard';

export const DOCTOR_ROUTES: Routes = [
  {
    path: '',
    component: DoctorLayout,
    canActivate: [authGuard, roleGuard],
    data: { role: 'doctor' },

    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      { path: 'dashboard', component: Dashboard },
      { path: 'appointments', component: Appointments },
      { path: 'patients', component: Patients },
      { path: 'consultations', component: Consultations },
      { path: 'clinical-notes', component: ClinicalNotes },
      { path: 'prescriptions', component: Prescriptions },
      { path: 'lab-orders', component: LabOrders },
      { path: 'lab-results', component: LabResults },
      { path: 'surgery-advice', component: SurgeryAdvice }
    ]
  }
];
