import { Routes } from '@angular/router';
import { ReceptionistLayout } from '../layouts/receptionist-layout/receptionist-layout';
import { Dashboard } from './dashboard/dashboard';
import { PatientList } from './patients/patient-list/patient-list';
import { AddPatient } from './patients/add-patient/add-patient';
import { PatientDetails } from './patients/patient-details/patient-details';
import { AppointmentList } from './appointments/appointment-list/appointment-list';
import { AddAppointment } from './appointments/add-appointment/add-appointment';
import { Queue } from './queue/queue';
import { Payments } from './payments/payments';
import { authGuard,roleGuard } from '../core/guards/auth-guard';

export const RECEPTIONIST_ROUTES: Routes = [
  {
    path: '',
    component: ReceptionistLayout,
    canActivate:[authGuard,roleGuard],
    data: {role:'receptionist'},
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'patients', component: PatientList },
      { path: 'patients/add', component: AddPatient },
      { path: 'patients/:id', component: PatientDetails },
      { path: 'appointments', component: AppointmentList },
      { path: 'appointments/add', component: AddAppointment },
      { path: 'queue', component: Queue },
      { path: 'payments', component: Payments }
    ]
  }
];
