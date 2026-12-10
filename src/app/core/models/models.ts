export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  telephone: string | null;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Service {
  id: number;
  nom: string;
  categorie: string;
  image: string | null;
  description: string | null;
  duree_minutes: number;
  prix: string;
}

export interface Praticien {
  id: number;
  nom: string;
  specialite: string | null;
}

export interface Creneau {
  heure: string;
  disponible: boolean;
}

export interface DetailReservation {
  id: number;
  service?: Service;
  praticien?: Praticien | null;
  heure_debut: string;
  heure_fin: string;
  prix: string;
}

export interface Reservation {
  id: number;
  date: string;
  heure_debut: string;
  heure_fin: string;
  statut: string;
  note: string | null;
  service?: Service;
  client?: Partial<User>;
  praticien?: Praticien;
  details?: DetailReservation[];
  prix_total?: number;
}
