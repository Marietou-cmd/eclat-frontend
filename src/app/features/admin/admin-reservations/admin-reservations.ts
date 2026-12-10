import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Salon } from '../../../core/services/salon';
import { Reservation } from '../../../core/models/models';

@Component({
  selector: 'app-admin-reservations',
  imports: [FormsModule],
  templateUrl: './admin-reservations.html',
  styleUrl: './admin-reservations.css',
})
export class AdminReservations {
  private salon = inject(Salon);

  liste = signal<Reservation[]>([]);
  chargement = signal(true);
  erreur = signal('');
  dateFiltre = signal('');
  aAnnuler = signal<number | null>(null);
  enCours = signal<number | null>(null);

  // Rendez-vous regroupés par jour
  groupes = computed(() => {
    const parJour = new Map<string, Reservation[]>();
    for (const r of this.liste()) {
      const j = this.jour(r);
      const jour = parJour.get(j) ?? [];
      jour.push(r);
      parJour.set(j, jour);
    }
    return [...parJour.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, items]) => ({
        date,
        libelle: this.libelleDate(date),
        items: items.sort((a, b) => this.heure(a).localeCompare(this.heure(b))),
      }));
  });

  constructor() {
    this.charger();
  }

  charger() {
    this.chargement.set(true);
    this.salon.reservationsAdmin(this.dateFiltre() || undefined).subscribe({
      next: (reponse) => {
        const liste = Array.isArray(reponse) ? reponse : ((reponse as any)?.data ?? []);
        this.liste.set(liste);
        this.erreur.set('');
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreur.set(
          e.status === 403
            ? "Accès réservé à l'administrateur."
            : 'Impossible de charger les rendez-vous.',
        );
        this.chargement.set(false);
      },
    });
  }

  changerDate(date: string) {
    this.dateFiltre.set(date);
    this.charger();
  }

  toutAfficher() {
    this.dateFiltre.set('');
    this.charger();
  }

  annuler(id: number) {
    this.enCours.set(id);
    this.salon.annulerAdmin(id).subscribe({
      next: () => {
        this.liste.update((l) => l.map((r) => (r.id === id ? { ...r, statut: 'annulee' } : r)));
        this.enCours.set(null);
        this.aAnnuler.set(null);
      },
      error: () => {
        this.enCours.set(null);
        this.erreur.set("L'annulation a échoué. Réessayez.");
      },
    });
  }

  // ---------- Outils d'affichage ----------
  private jour(r: Reservation): string {
    return r.date.substring(0, 10);
  }
  soins(r: Reservation): string {
    const noms = (r.details ?? []).map((d) => d.service?.nom).filter(Boolean);
    return noms.length ? noms.join(' · ') : (r.service?.nom ?? 'Soin');
  }

  praticiennes(r: Reservation): string {
    const noms = [...new Set((r.details ?? []).map((d) => d.praticien?.nom).filter(Boolean))];
    return noms.length ? noms.join(', ') : (r.praticien?.nom ?? '—');
  }

  heure(r: Reservation): string {
    return r.heure_debut.substring(0, 5);
  }

  private estAVenir(r: Reservation): boolean {
    return (
      r.statut !== 'annulee' &&
      new Date(`${this.jour(r)}T${this.heure(r)}:00`).getTime() > Date.now()
    );
  }

  peutAnnuler(r: Reservation): boolean {
    return this.estAVenir(r);
  }

  statut(r: Reservation): string {
    if (r.statut === 'annulee') return 'Annulé';
    return this.estAVenir(r) ? 'Confirmé' : 'Terminé';
  }

  libelleDate(date: string): string {
    return new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
