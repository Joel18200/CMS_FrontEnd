import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';

export const authGuard: CanActivateFn = (route, state) => {

  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url }
  });
};

export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  const user = auth.getCurrentUser();
  const requiredRole = route.data['role'];

  if (!auth.isLoggedIn() || !user) {
    return router.createUrlTree(['/login']);
  }

  if (user.role === requiredRole) {
    return true;
  }

  const roleRoutes: Record<string, string> = {
    doctor: '/doctor/dashboard',
    receptionist: '/receptionist/dashboard',
    pharmacist: '/pharmacist/dashboard',
    lab_technician: '/lab-technician/dashboard'
  };

  return router.createUrlTree([
    roleRoutes[user.role] || '/login'
  ]);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    const user = auth.getCurrentUser();

    const roleRoutes: Record<string, string> = {
      doctor: '/doctor/dashboard',
      receptionist: '/receptionist/dashboard',
      pharmacist: '/pharmacist/dashboard',
      lab_technician: '/lab-technician/dashboard'
    };

    return router.parseUrl(
      roleRoutes[user?.role ?? ''] || '/'
    );
  }

  return true;
};

