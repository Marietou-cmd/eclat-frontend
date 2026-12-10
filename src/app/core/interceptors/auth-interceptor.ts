import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getToken();

  const requete = req.clone({
    setHeaders: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  return next(requete).pipe(
    catchError((erreur: HttpErrorResponse) => {
      // Token expiré ou invalide : on déconnecte et on renvoie vers la connexion
      if (erreur.status === 401 && token) {
        auth.effacerSession();
        router.navigate(['/connexion']);
      }
      return throwError(() => erreur);
    }),
  );
};
