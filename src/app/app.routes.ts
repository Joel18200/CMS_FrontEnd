
import { Routes } from '@angular/router';
import { Landing } from './pages/landing/landing';
import { Login } from './pages/login/login';
import { guestGuard } from './core/guards/auth-guard';
import { NotFound } from './pages/not-found/not-found';

export const routes: Routes = [
  {
    path: '',
    component: Landing,
    canActivate: [guestGuard]
  },
  {
    path: 'login',
    component: Login,
    canActivate: [guestGuard]
  },
  {
    path: 'admin',
    loadChildren: () =>
      import('./admin/admin.routes').then(m => m.ADMIN_ROUTES)
  },
  {
    path: 'doctor',
    loadChildren: () =>
      import('./doctor/doctor.routes').then(m => m.DOCTOR_ROUTES)
  },
  {
    path: 'receptionist',
    loadChildren: () =>
      import('./receptionist/receptionist.routes').then(m => m.RECEPTIONIST_ROUTES)
  },
  {
    path: 'pharmacist',
    loadChildren: () =>
      import('./pharmacist/pharmacist.routes').then(m => m.PHARMACIST_ROUTES)
  },
  {
    path: 'lab-technician',
    loadChildren: () =>
      import('./lab-technician/lab-technician.routes').then(m => m.LAB_TECHNICIAN_ROUTES)
  },
  {
    path: '**',
    component: NotFound
  }
];
