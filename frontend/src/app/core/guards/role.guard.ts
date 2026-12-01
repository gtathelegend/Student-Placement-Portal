import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../models';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state?: RouterStateSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/auth/login']);
  }

  const rawRoles = route.data['roles'] as UserRole[] | undefined;
  const rawRole = route.data['role'] as UserRole | undefined;

  let allowedRoles: UserRole[] = [];
  if (Array.isArray(rawRoles) && rawRoles.length > 0) {
    allowedRoles = rawRoles;
  } else if (rawRole) {
    allowedRoles = [rawRole];
  }

  // If no specific roles are required, allow access
  if (allowedRoles.length === 0) {
    return true;
  }

  const userRole = auth.userRole();
  if (userRole && allowedRoles.includes(userRole)) {
    return true;
  }

  // Access denied: Determine safe fallback
  const isStaff = userRole === 'admin' || userRole === 'placement_officer';
  const fallback = isStaff ? '/admin/dashboard' : '/student/dashboard';

  // Prevent redirect loops if already attempting to navigate to the fallback
  if (state?.url && (state.url === fallback || state.url.startsWith(fallback))) {
    return router.createUrlTree(['/auth/login']);
  }

  return router.createUrlTree([fallback]);
};

