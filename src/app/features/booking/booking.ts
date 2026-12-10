import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Salon } from '../../core/services/salon';
import { Creneau, Praticien, Reservation, Service } from '../../core/models/models';

interface Jour {
  date: string;
  jour: string;
  numero: number;
  mois: string;
}

interface LigneSoin {
  service: string;
  praticien: string;
  debut: string;
  fin: string;
  prix: string;
}

interface Confirmation {
  lignes: LigneSoin[];
  date: string;
  total: string;
}

const MAX_SOINS = 5;

@Component({
  selector: 'app-booking',
  imports: [FormsModule, RouterLink],
  templateUrl: './booking.html',
  styleUrl: './booking.css',
})
export class Booking {
  private salon = inject(Salon);
  private route = inject(ActivatedRoute);

  etape = signal(1);
  chargement = signal(true);
  erreur = signal('');
  envoi = signal(false);

  services = signal<Service[]>([]);
  praticiens = signal<Praticien[]>([]);

  // Un rendez-vous peut contenir plusieurs soins (DetailReservation), enchaînés
  servicesChoisis = signal<number[]>([]);
  // Praticienne choisie pour chaque soin : { idDuSoin: idPraticienne }, 0 = « Aucune préférence »
  praticienParSoin = signal<Record<number, number>>({});
  dateChoisie = signal<string | null>(null);
  heureChoisie = signal<string | null>(null);
  horaires = signal<Creneau[]>([]);
  chargementHoraires = signal(false);
  note = signal('');
  confirmation = signal<Confirmation | null>(null);

  jours: Jour[] = this.genererJours(12);

  // Les soins dans l'ordre où la cliente les a choisis
  soins = computed(() =>
    this.servicesChoisis()
      .map((id) => this.services().find((s) => s.id === id))
      .filter((s): s is Service => !!s),
  );

  dureeTotale = computed(() => this.soins().reduce((t, s) => t + s.duree_minutes, 0));
  prixTotal = computed(() => this.soins().reduce((t, s) => t + Number(s.prix), 0));

  // Planning prévu : chaque soin commence quand le précédent se termine
  planning = computed(() => {
    const debut = this.heureChoisie();
    if (!debut) return [] as { soin: Service; debut: string; fin: string }[];
    let courant = this.versMinutes(debut);
    return this.soins().map((soin) => {
      const d = this.enHeure(courant);
      courant += soin.duree_minutes;
      return { soin, debut: d, fin: this.enHeure(courant) };
    });
  });

  peutContinuer = computed(() => {
    if (this.etape() === 1) return this.servicesChoisis().length > 0;
    if (this.etape() === 2) return this.heureChoisie() !== null;
    return true;
  });

  constructor() {
    forkJoin({
      services: this.salon.services(),
      praticiens: this.salon.praticiens(),
    }).subscribe({
      next: ({ services, praticiens }) => {
        this.services.set(services);
        this.praticiens.set(praticiens);
        // Si on arrive depuis une carte de soin (?service=3), on le présélectionne
        const choisi = Number(this.route.snapshot.queryParamMap.get('service'));
        if (choisi && services.some((s) => s.id === choisi)) {
          this.servicesChoisis.set([choisi]);
          this.praticienParSoin.set({ [choisi]: 0 });
        }
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les soins. Le serveur est-il joignable ?');
        this.chargement.set(false);
      },
    });
  }

  // ---------- Étape 1 ----------
  estChoisi(id: number): boolean {
    return this.servicesChoisis().includes(id);
  }

  basculerService(id: number) {
    const liste = this.servicesChoisis();
    if (liste.includes(id)) {
      this.servicesChoisis.set(liste.filter((x) => x !== id));
    } else if (liste.length < MAX_SOINS) {
      this.servicesChoisis.set([...liste, id]);
      // Par défaut : aucune préférence pour ce soin
      this.praticienParSoin.update((m) => ({ ...m, [id]: m[id] ?? 0 }));
    } else {
      this.erreur.set(`Vous pouvez réserver jusqu'à ${MAX_SOINS} soins à la fois.`);
      return;
    }
    this.erreur.set('');
    this.reinitialiserHoraires();
  }

  praticienDe(serviceId: number): number {
    return this.praticienParSoin()[serviceId] ?? 0;
  }

  nomPraticien(serviceId: number): string {
    const id = this.praticienDe(serviceId);
    if (id === 0) return 'Aucune préférence';
    return this.praticiens().find((p) => p.id === id)?.nom ?? '';
  }

  choisirPraticien(serviceId: number, praticienId: number) {
    this.praticienParSoin.update((m) => ({ ...m, [serviceId]: Number(praticienId) }));
    this.reinitialiserHoraires();
  }

  private reinitialiserHoraires() {
    this.dateChoisie.set(null);
    this.heureChoisie.set(null);
    this.horaires.set([]);
  }

  // ---------- Étape 2 ----------
  choisirDate(date: string) {
    this.dateChoisie.set(date);
    this.chargerHoraires();
  }

  private lignesEnvoi() {
    return this.servicesChoisis().map((id) => {
      const pid = this.praticienDe(id);
      return { service_id: id, praticien_id: pid ? pid : null };
    });
  }

  private chargerHoraires() {
    const date = this.dateChoisie();
    if (this.servicesChoisis().length === 0 || !date) return;

    this.heureChoisie.set(null);
    this.horaires.set([]);
    this.chargementHoraires.set(true);

    this.salon.creneauxEnchaines(date, this.lignesEnvoi()).subscribe({
      next: (liste) => {
        // Si la cliente a changé de date entre-temps, on ignore cette réponse
        if (this.dateChoisie() !== date) return;
        this.horaires.set(liste);
        this.chargementHoraires.set(false);
      },
      error: () => {
        if (this.dateChoisie() !== date) return;
        this.horaires.set([]);
        this.chargementHoraires.set(false);
      },
    });
  }

  // ---------- Navigation ----------
  suivant() {
    if (!this.peutContinuer()) return;
    this.erreur.set('');
    this.etape.update((e) => Math.min(3, e + 1));
  }

  retour() {
    this.erreur.set('');
    this.etape.update((e) => Math.max(1, e - 1));
  }

  // ---------- Étape 3 ----------
  confirmer() {
    const heure = this.heureChoisie();
    const date = this.dateChoisie();
    if (!heure || !date || this.servicesChoisis().length === 0) return;

    this.envoi.set(true);
    this.erreur.set('');

    this.salon
      .reserver({
        date,
        heure_debut: heure,
        details: this.lignesEnvoi(),
        note: this.note().trim() || null,
      })
      .subscribe({
        next: (r: Reservation) => {
          this.confirmation.set(this.construireConfirmation(r, date));
          this.envoi.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.envoi.set(false);
          this.erreur.set(this.messageErreur(e));
          if (e.status === 422) {
            // Créneau pris entre-temps : retour au choix de l'heure, liste rafraîchie
            this.etape.set(2);
            this.chargerHoraires();
          }
        },
      });
  }

  private construireConfirmation(r: Reservation, date: string): Confirmation {
    const details = r.details ?? [];
    const lignes: LigneSoin[] = details.map((d) => ({
      service: d.service?.nom ?? 'Soin',
      praticien: d.praticien?.nom ?? '—',
      debut: d.heure_debut.substring(0, 5),
      fin: d.heure_fin.substring(0, 5),
      prix: Number(d.prix).toLocaleString('fr-FR') + ' FCFA',
    }));
    const total = r.prix_total ?? this.prixTotal();
    return {
      lignes,
      date: this.libelleDate(date),
      total: Number(total).toLocaleString('fr-FR') + ' FCFA',
    };
  }

  recommencer() {
    this.confirmation.set(null);
    this.etape.set(1);
    this.servicesChoisis.set([]);
    this.praticienParSoin.set({});
    this.reinitialiserHoraires();
    this.note.set('');
    this.erreur.set('');
  }

  // ---------- Outils d'affichage ----------
  prix(s: Service): string {
    return Number(s.prix).toLocaleString('fr-FR') + ' FCFA';
  }

  fcfa(n: number): string {
    return n.toLocaleString('fr-FR') + ' FCFA';
  }

  libelleDate(date: string): string {
    return new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  private versMinutes(h: string): number {
    const [hh, mm] = h.split(':').map(Number);
    return hh * 60 + mm;
  }

  private enHeure(min: number): string {
    return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  }

  private genererJours(nombre: number): Jour[] {
    const liste: Jour[] = [];
    for (let i = 0; i < nombre; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const jj = String(d.getDate()).padStart(2, '0');
      liste.push({
        date: `${d.getFullYear()}-${mm}-${jj}`,
        jour: d.toLocaleDateString('fr-FR', { weekday: 'short' }),
        numero: d.getDate(),
        mois: d.toLocaleDateString('fr-FR', { month: 'short' }),
      });
    }
    return liste;
  }

  private messageErreur(e: HttpErrorResponse): string {
    if (e.status === 0) return 'Serveur injoignable. Réessayez dans un instant.';
    const erreurs = e.error?.errors;
    if (erreurs) return (Object.values(erreurs)[0] as string[])[0];
    return e.error?.message || 'Une erreur est survenue. Réessayez.';
  }
}
