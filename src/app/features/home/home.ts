import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Salon } from '../../core/services/salon';
import { Service } from '../../core/models/models';

@Component({
  selector: 'app-home',
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private salon = inject(Salon);
  private router = inject(Router);

  categories = ['Tous', 'Visage', 'Corps', 'Beauté'];

  services = signal<Service[]>([]);
  categorie = signal('Tous');
  chargement = signal(true);
  erreur = signal('');

  // La liste affichée change toute seule quand on clique sur un filtre
  affiches = computed(() => {
    const c = this.categorie();
    return c === 'Tous' ? this.services() : this.services().filter((s) => s.categorie === c);
  });

  constructor() {
    this.salon.services().subscribe({
      next: (liste) => {
        this.services.set(liste);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les soins. Le serveur Laravel est-il lancé ?');
        this.chargement.set(false);
      },
    });
  }

  prix(s: Service): string {
    return Number(s.prix).toLocaleString('fr-FR') + ' FCFA';
  }

  reserver(s?: Service) {
    this.router.navigate(['/reserver'], s ? { queryParams: { service: s.id } } : {});
  }
}
