import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.estConnecte()) {
    return true;
  }

  // Pas connecté : direction la page de connexion, avec la page voulue en mémoire
  return router.createUrlTree(['/connexion'], { queryParams: { retour: state.url } });
};
