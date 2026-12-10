import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, User } from '../models/models';

const CLE_TOKEN = 'eclat_token';
const CLE_USER = 'eclat_user';

@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  // L'utilisateur connecté (ou null). Les pages s'adaptent automatiquement quand il change.
  readonly user = signal<User | null>(this.lireUser());
  readonly estConnecte = computed(() => this.user() !== null);

  getToken(): string | null {
    try {
      return localStorage.getItem(CLE_TOKEN);
    } catch {
      return null;
    }
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.api}/login`, { email, password })
      .pipe(tap((reponse) => this.sauvegarder(reponse)));
  }

  register(donnees: {
    name: string;
    email: string;
    password: string;
    telephone?: string | null;
  }): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.api}/register`, donnees)
      .pipe(tap((reponse) => this.sauvegarder(reponse)));
  }

  logout(): void {
    const token = this.getToken();
    if (token) {
      // On prévient le serveur pour qu'il supprime le token
      this.http
        .post(`${this.api}/logout`, {}, { headers: { Authorization: `Bearer ${token}` } })
        .subscribe({ error: () => {} });
    }
    this.effacerSession();
  }

  // Efface le token et l'utilisateur côté navigateur
  effacerSession(): void {
    try {
      localStorage.removeItem(CLE_TOKEN);
      localStorage.removeItem(CLE_USER);
    } catch {}
    this.user.set(null);
  }

  private sauvegarder(reponse: AuthResponse): void {
    try {
      localStorage.setItem(CLE_TOKEN, reponse.token);
      localStorage.setItem(CLE_USER, JSON.stringify(reponse.user));
    } catch {}
    this.user.set(reponse.user);
  }

  private lireUser(): User | null {
    try {
      const texte = localStorage.getItem(CLE_USER);
      return texte ? (JSON.parse(texte) as User) : null;
    } catch {
      return null;
    }
  }
}
