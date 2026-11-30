import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GrilleAnnonces } from '../annonces/grille-annonces';

/** Page d'accueil publique : titre, accroche (docs/sujet/contexte.md §1), puis directement les annonces (ADR 0030). */
@Component({
  selector: 'app-accueil',
  imports: [GrilleAnnonces],
  template: `
    <main class="page page-large">
      <h1 class="maison">La Petite Maison de l’Épouvante</h1>
      <p class="accroche">Le lieu de rêve pour frissonner</p>
      <app-grille-annonces />
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Accueil {}
