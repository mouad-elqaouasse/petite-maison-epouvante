import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from './compte/session.service';
import { MenuMembre } from './menu/menu-membre';

/** Défilement à partir duquel la barre devient opaque : le contenu passe dessous. */
const SEUIL_OPAQUE_PX = 8;

/**
 * Barre commune : logo, « Annonces » et « Publier » ; à droite, cloche et menu du membre, ou « Se connecter » pour un
 * visiteur. Transparente en haut de page, opaque au défilement. Sur téléphone, les liens d'un membre passent dans son
 * menu ; un visiteur garde « Annonces » dans la barre.
 */
@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MenuMembre],
  selector: 'app-root',
  template: `
    @let etat = session.etat();
    <header class="entete" [class.entete-opaque]="opaque()" [class.entete-connecte]="etat.etat === 'connecte'">
      <nav class="entete-nav" aria-label="Navigation principale">
        <a routerLink="/" class="entete-maison">La Petite Maison</a>
        <ul class="entete-liens">
          <li>
            <a routerLink="/annonces" routerLinkActive="actif" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }">Annonces</a>
          </li>
          @if (etat.etat === 'connecte') {
            <li>
              <a routerLink="/annonces/nouvelle" routerLinkActive="actif" ariaCurrentWhenActive="page">Publier</a>
            </li>
          }
        </ul>
        <div class="entete-compte">
          @switch (etat.etat) {
            @case ('connecte') {
              <a routerLink="/notifications" class="entete-cloche" routerLinkActive="actif" ariaCurrentWhenActive="page">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
                     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 7.5H4c0-1 2-2.5 2-7.5Z" />
                  <path d="M10 20.5a2.25 2.25 0 0 0 4 0" />
                </svg>
                <span class="visuellement-masque">Mes notifications</span>
              </a>
              <app-menu-membre [nom]="etat.nom" />
            }
            @case ('verification') {}
            @default {
              <button type="button" class="entete-connexion" (click)="session.connecter()">Se connecter</button>
            }
          }
        </div>
      </nav>
    </header>
    <router-outlet />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly session = inject(SessionService);
  protected readonly opaque = signal(false);

  constructor() {
    const mesurer = () => this.opaque.set(window.scrollY > SEUIL_OPAQUE_PX);
    mesurer();
    // Écouteur posé à la main : le signal ne relance l'affichage qu'au passage du seuil, pas à chaque défilement.
    window.addEventListener('scroll', mesurer, { passive: true });
    inject(DestroyRef).onDestroy(() => window.removeEventListener('scroll', mesurer));
  }
}
