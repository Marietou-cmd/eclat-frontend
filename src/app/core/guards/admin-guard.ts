import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

export const adminGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (!auth.estConnecte()) {
    return router.createUrlTree(['/connexion'], { queryParams: { retour: '/admin' } });
  }
  if (auth.user()?.role === 'admin') {
    return true;
  }
  return router.createUrlTree(['/']);
};
