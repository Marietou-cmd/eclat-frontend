import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Salon } from '../../core/services/salon';
import { Reservation } from '../../core/models/models';

@Component({
  selector: 'app-appointments',
  imports: [RouterLink],
  templateUrl: './appointments.html',
  styleUrl: './appointments.css',
})
export class Appointments {
  private salon = inject(Salon);

  rendezVous = signal<Reservation[]>([]);
  chargement = signal(true);
  erreur = signal('');
  aConfirmer = signal<number | null>(null); // rendez-vous dont on demande « Sûr(e) ? »
  enCours = signal<number | null>(null); // rendez-vous en cours d'annulation

  aVenir = computed(() =>
    this.rendezVous()
      .filter((r) => this.estAVenir(r))
      .sort((a, b) => this.debut(a).getTime() - this.debut(b).getTime()),
  );

  passes = computed(() =>
    this.rendezVous()
      .filter((r) => !this.estAVenir(r))
      .sort((a, b) => this.debut(b).getTime() - this.debut(a).getTime()),
  );

  constructor() {
    this.salon.mesReservations().subscribe({
      next: (reponse) => {
        // On accepte une liste simple ou une liste paginée { data: [...] }
        const liste = Array.isArray(reponse) ? reponse : ((reponse as any)?.data ?? []);
        this.rendezVous.set(liste);
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreur.set(
          e.status === 0
            ? 'Serveur injoignable. Vérifiez que « php artisan serve » est lancé.'
            : 'Impossible de charger vos rendez-vous.',
        );
        this.chargement.set(false);
      },
    });
  }

  annuler(id: number) {
    this.enCours.set(id);
    this.erreur.set('');
    this.salon.annuler(id).subscribe({
      next: () => {
        this.rendezVous.update((liste) =>
          liste.map((r) => (r.id === id ? { ...r, statut: 'annulee' } : r)),
        );
        this.enCours.set(null);
        this.aConfirmer.set(null);
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(null);
        this.erreur.set(e.error?.message || "L'annulation a échoué. Réessayez.");
      },
    });
  }

  // ---------- Outils d'affichage ----------
  private jour(r: Reservation): string {
    return r.date.substring(0, 10); // « 2026-10-23 » (même si l'API envoie une date complète)
  }

  heure(r: Reservation): string {
    return r.heure_debut.substring(0, 5); // « 09:00 »
  }

  private debut(r: Reservation): Date {
    return new Date(`${this.jour(r)}T${this.heure(r)}:00`);
  }

  private estAVenir(r: Reservation): boolean {
    return r.statut !== 'annulee' && this.debut(r).getTime() > Date.now();
  }

  libelleDate(r: Reservation): string {
    return new Date(this.jour(r) + 'T12:00:00').toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  statut(r: Reservation): string {
    if (r.statut === 'annulee') return 'Annulé';
    return this.estAVenir(r) ? 'Confirmé' : 'Terminé';
  }

  peutAnnuler(r: Reservation): boolean {
    return this.estAVenir(r);
  }

  prix(r: Reservation): string {
    const total = r.prix_total ?? (r.service ? Number(r.service.prix) : null);
    return total !== null ? Number(total).toLocaleString('fr-FR') + ' FCFA' : '';
  }

  // « Massage · Manucure » : tous les soins du rendez-vous
  soins(r: Reservation): string {
    const noms = (r.details ?? []).map((d) => d.service?.nom).filter(Boolean);
    return noms.length ? noms.join(' · ') : (r.service?.nom ?? 'Soin');
  }

  praticiennes(r: Reservation): string {
    const noms = [...new Set((r.details ?? []).map((d) => d.praticien?.nom).filter(Boolean))];
    return noms.length ? noms.join(', ') : (r.praticien?.nom ?? '—');
  }
}
