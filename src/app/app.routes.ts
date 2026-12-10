import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { Login } from './features/auth/login/login';
import { Booking } from './features/booking/booking';
import { Appointments } from './features/appointments/appointments';
import { authGuard } from './core/guards/auth-guard';

import { Admin } from './features/admin/admin/admin';
import { adminGuard } from './core/guards/admin-guard';

export const routes: Routes = [
  {
    path: 'admin',
    component: Admin,
    canActivate: [adminGuard],
    title: 'Administration · Salon Éclat',
  },
  { path: '', component: Home, title: 'Salon Éclat' },
  { path: 'connexion', component: Login, title: 'Connexion · Salon Éclat' },
  {
    path: 'reserver',
    component: Booking,
    canActivate: [authGuard],
    title: 'Réserver · Salon Éclat',
  },
  {
    path: 'mes-rendez-vous',
    component: Appointments,
    canActivate: [authGuard],
    title: 'Mes rendez-vous · Salon Éclat',
  },
  { path: '**', redirectTo: '' },
];
