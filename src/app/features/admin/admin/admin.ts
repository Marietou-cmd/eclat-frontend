import { Component, signal } from '@angular/core';
import { AdminServices } from '../admin-services/admin-services';
import { AdminReservations } from '../admin-reservations/admin-reservations';

@Component({
  selector: 'app-admin',
  imports: [AdminServices, AdminReservations],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin {
  onglet = signal<'rdv' | 'soins'>('rdv');
}
