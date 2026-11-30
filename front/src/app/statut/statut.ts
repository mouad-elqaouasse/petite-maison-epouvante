import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Compte } from '../compte/compte';
import { Versions } from '../versions/versions';

/** Page de démonstration, sans lien dans le menu : versions en ligne (SQ-03) et compte connecté (SQ-06). */
@Component({
  selector: 'app-statut',
  imports: [Versions, Compte],
  template: `
    <main class="page">
      <h1 class="titre-ecran titre-statut">Statut</h1>
      <app-versions />
      <app-compte />
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Statut {}
