import { Routes } from '@angular/router';
import { Accueil } from './accueil/accueil';
import { ListeAnnonces } from './annonces/liste-annonces';
import { PublierAnnonce } from './annonces/publier-annonce';
import { CentresInteret } from './centres-interet/centres-interet';
import { connexionGuard } from './compte/connexion.guard';
import { Notifications } from './notifications/notifications';
import { Statut } from './statut/statut';

export const routes: Routes = [
  { path: '', component: Accueil, title: 'La Petite Maison de l’Épouvante' },
  // Lecture publique des annonces (ADR 0030) ; publier est réservé aux membres connectés (US1a).
  { path: 'annonces', component: ListeAnnonces, title: 'Annonces — La Petite Maison de l’Épouvante' },
  {
    path: 'annonces/nouvelle',
    component: PublierAnnonce,
    canActivate: [connexionGuard],
    title: 'Publier une annonce — La Petite Maison de l’Épouvante',
  },
  // US2 : catégories suivies du membre connecté.
  {
    path: 'centres-interet',
    component: CentresInteret,
    canActivate: [connexionGuard],
    title: 'Mes centres d’intérêt — La Petite Maison de l’Épouvante',
  },
  // US3 : notifications du membre connecté (lecture seule).
  {
    path: 'notifications',
    component: Notifications,
    canActivate: [connexionGuard],
    title: 'Mes notifications — La Petite Maison de l’Épouvante',
  },
  // Page de démonstration (versions, compte), sans lien dans le menu.
  { path: 'statut', component: Statut, title: 'Statut — La Petite Maison de l’Épouvante' },
  { path: '**', redirectTo: '' },
];
