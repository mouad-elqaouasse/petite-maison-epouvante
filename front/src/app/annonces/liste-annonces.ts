import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AnnoncesService } from './annonces.service';
import { GrilleAnnonces } from './grille-annonces';

/** Écran « Annonces » (US1a) : annonces publiées, la plus récente d'abord. Public (ADR 0030). */
@Component({
  selector: 'app-liste-annonces',
  imports: [GrilleAnnonces],
  templateUrl: './liste-annonces.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListeAnnonces {
  protected readonly publiee = inject(AnnoncesService).prendrePublication();
}
