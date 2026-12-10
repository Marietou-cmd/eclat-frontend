import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  mode = signal<'connexion' | 'inscription'>('connexion');
  name = signal('');
  email = signal('');
  telephone = signal('');
  password = signal('');
  erreur = signal('');
  envoi = signal(false);

  changerMode(m: 'connexion' | 'inscription') {
    this.mode.set(m);
    this.erreur.set('');
  }

  valider() {
    this.erreur.set('');
    const inscription = this.mode() === 'inscription';

    if (!this.email().trim() || !this.password()) {
      this.erreur.set('Veuillez renseigner votre e-mail et votre mot de passe.');
      return;
    }
    if (inscription && !this.name().trim()) {
      this.erreur.set('Veuillez renseigner votre nom.');
      return;
    }
    if (inscription && this.password().length < 8) {
      this.erreur.set('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    this.envoi.set(true);

    const appel = inscription
      ? this.auth.register({
          name: this.name().trim(),
          email: this.email().trim(),
          password: this.password(),
          telephone: this.telephone().trim() || null,
        })
      : this.auth.login(this.email().trim(), this.password());

    appel.subscribe({
      next: () => {
        this.envoi.set(false);
        // Si on venait d'une page protégée, on y retourne
        const retour = this.route.snapshot.queryParamMap.get('retour');
        const sur = retour && retour.startsWith('/') && !retour.startsWith('//');
        this.router.navigateByUrl(sur ? retour : '/');
      },
      error: (e: HttpErrorResponse) => {
        this.envoi.set(false);
        this.erreur.set(this.messageErreur(e));
      },
    });
  }

  private messageErreur(e: HttpErrorResponse): string {
    if (e.status === 0) {
      return 'Serveur injoignable. Vérifiez que « php artisan serve » est lancé.';
    }
    // Laravel renvoie { message, errors: { champ: ["message"] } }
    const erreurs = e.error?.errors;
    if (erreurs) {
      const premiere = Object.values(erreurs)[0] as string[];
      return premiere[0];
    }
    return e.error?.message || 'Une erreur est survenue. Réessayez.';
  }
}
