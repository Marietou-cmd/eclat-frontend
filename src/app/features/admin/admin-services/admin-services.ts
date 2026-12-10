import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { DonneesService, Salon } from '../../../core/services/salon';
import { Service } from '../../../core/models/models';

@Component({
  selector: 'app-admin-services',
  imports: [FormsModule],
  templateUrl: './admin-services.html',
  styleUrl: './admin-services.css',
})
export class AdminServices {
  private salon = inject(Salon);

  categories = ['Visage', 'Corps', 'Beauté'];
  photos = [
    { fichier: 'soin-visage.jpg', nom: 'Soin du visage' },
    { fichier: 'massage.jpg', nom: 'Massage' },
    { fichier: 'manucure.jpg', nom: 'Manucure' },
    { fichier: 'rituel-spa.jpg', nom: 'Rituel spa' },
    { fichier: 'soin-nourrissant.jpg', nom: 'Soin nourrissant' },
    { fichier: 'pedicure.jpg', nom: 'Pédicure' },
  ];

  liste = signal<Service[]>([]);
  chargement = signal(true);
  erreur = signal('');

  // Formulaire (ajout ou modification)
  formOuvert = signal(false);
  editId = signal<number | null>(null);
  nom = signal('');
  categorie = signal('Visage');
  description = signal('');
  duree = signal<number | null>(null);
  prix = signal<number | null>(null);
  image = signal('');
  envoi = signal(false);

  // Suppression : id du soin pour lequel on demande confirmation
  aSupprimer = signal<number | null>(null);

  constructor() {
    this.charger();
  }

  charger() {
    this.salon.services().subscribe({
      next: (services) => {
        this.liste.set(services);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les soins.');
        this.chargement.set(false);
      },
    });
  }

  ouvrirAjout() {
    this.editId.set(null);
    this.nom.set('');
    this.categorie.set('Visage');
    this.description.set('');
    this.duree.set(null);
    this.prix.set(null);
    this.image.set('');
    this.erreur.set('');
    this.formOuvert.set(true);
  }

  ouvrirEdition(s: Service) {
    this.editId.set(s.id);
    this.nom.set(s.nom);
    this.categorie.set(s.categorie);
    this.description.set(s.description ?? '');
    this.duree.set(s.duree_minutes);
    this.prix.set(Number(s.prix));
    this.image.set(s.image ?? '');
    this.erreur.set('');
    this.formOuvert.set(true);
  }

  fermer() {
    this.formOuvert.set(false);
    this.erreur.set('');
  }

  enregistrer() {
    this.erreur.set('');
    const duree = Number(this.duree());
    const prix = Number(this.prix());

    if (!this.nom().trim()) return this.erreur.set('Le nom du soin est obligatoire.');
    if (!duree || duree <= 0) return this.erreur.set('Indiquez une durée en minutes.');
    if (this.prix() === null || prix < 0) return this.erreur.set('Indiquez un prix valide.');

    const donnees: DonneesService = {
      nom: this.nom().trim(),
      categorie: this.categorie(),
      description: this.description().trim() || null,
      duree_minutes: duree,
      prix,
      image: this.image() || null,
    };

    const id = this.editId();
    const appel =
      id === null ? this.salon.creerService(donnees) : this.salon.modifierService(id, donnees);

    this.envoi.set(true);
    appel.subscribe({
      next: () => {
        this.envoi.set(false);
        this.formOuvert.set(false);
        this.charger();
      },
      error: (e: HttpErrorResponse) => {
        this.envoi.set(false);
        this.erreur.set(this.messageErreur(e));
      },
    });
  }

  supprimer(id: number) {
    this.erreur.set('');
    this.salon.supprimerService(id).subscribe({
      next: () => {
        this.aSupprimer.set(null);
        this.charger();
      },
      error: (e: HttpErrorResponse) => {
        this.aSupprimer.set(null);
        this.erreur.set(
          e.status === 403
            ? "Vous n'avez pas le droit de supprimer ce soin."
            : 'Ce soin ne peut pas être supprimé (des rendez-vous y sont probablement liés).',
        );
      },
    });
  }

  prixAffiche(s: Service): string {
    return Number(s.prix).toLocaleString('fr-FR') + ' FCFA';
  }

  private messageErreur(e: HttpErrorResponse): string {
    if (e.status === 0) return 'Serveur injoignable. Vérifiez que « php artisan serve » est lancé.';
    if (e.status === 403) return "Action réservée à l'administrateur.";
    const erreurs = e.error?.errors;
    if (erreurs) return (Object.values(erreurs)[0] as string[])[0];
    return e.error?.message || 'Une erreur est survenue. Réessayez.';
  }
}
