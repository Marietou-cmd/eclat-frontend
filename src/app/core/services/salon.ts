import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Creneau, Praticien, Reservation, Service } from '../models/models';

export interface DonneesService {
  nom: string;
  categorie: string;
  description: string | null;
  duree_minutes: number;
  prix: number;
  image: string | null;
}

@Injectable({ providedIn: 'root' })
export class Salon {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  services(): Observable<Service[]> {
    return this.http.get<Service[]>(`${this.api}/services`);
  }

  praticiens(): Observable<Praticien[]> {
    return this.http.get<Praticien[]>(`${this.api}/praticiens`);
  }

  creneaux(praticienId: number, serviceId: number, date: string): Observable<Creneau[]> {
    const params = new HttpParams()
      .set('praticien_id', praticienId)
      .set('service_id', serviceId)
      .set('date', date);
    return this.http.get<Creneau[]>(`${this.api}/creneaux`, { params });
  }

  // Heures de début possibles pour enchaîner plusieurs soins (praticien facultatif)
  creneauxEnchaines(
    date: string,
    details: { service_id: number; praticien_id: number | null }[],
  ): Observable<Creneau[]> {
    let params = new HttpParams().set('date', date);
    details.forEach((d, i) => {
      params = params.set(`details[${i}][service_id]`, d.service_id);
      if (d.praticien_id) params = params.set(`details[${i}][praticien_id]`, d.praticien_id);
    });
    return this.http.get<Creneau[]>(`${this.api}/creneaux/enchaine`, { params });
  }

  reserver(donnees: {
    date: string;
    heure_debut: string;
    details: { service_id: number; praticien_id: number | null }[];
    note?: string | null;
  }): Observable<Reservation> {
    return this.http.post<Reservation>(`${this.api}/reservations`, donnees);
  }

  mesReservations(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.api}/reservations`);
  }

  annuler(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.api}/reservations/${id}`, { statut: 'annulee' });
  }

  // ---------- Administration des soins ----------
  creerService(donnees: DonneesService): Observable<Service> {
    return this.http.post<Service>(`${this.api}/services`, donnees);
  }

  modifierService(id: number, donnees: DonneesService): Observable<Service> {
    return this.http.patch<Service>(`${this.api}/services/${id}`, donnees);
  }

  supprimerService(id: number): Observable<unknown> {
    return this.http.delete(`${this.api}/services/${id}`);
  }
  // ---------- Administration des rendez-vous ----------
  reservationsAdmin(date?: string): Observable<Reservation[]> {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    return this.http.get<Reservation[]>(`${this.api}/admin/reservations`, { params });
  }

  annulerAdmin(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.api}/admin/reservations/${id}/annuler`, {});
  }
}
