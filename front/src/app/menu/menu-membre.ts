import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { SessionService } from '../compte/session.service';

/**
 * Menu du membre : un bouton (initiale et nom) déplie une liste de liens. Motif « disclosure » (aria-expanded,
 * aria-controls) et non role="menu" : ce sont des liens de navigation, parcourus avec Tab. Échap referme et rend le
 * focus au bouton ; les flèches, Origine et Fin sont un confort en plus. Reste dans le DOM, masqué par « hidden ».
 */
@Component({
  selector: 'app-menu-membre',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <button
      #bouton
      type="button"
      class="membre-bouton"
      aria-controls="menu-membre"
      [attr.aria-expanded]="ouvert()"
      (click)="ouvert.set(!ouvert())"
    >
      <span class="membre-initiale" aria-hidden="true">{{ initiale() }}</span>
      <span class="entete-membre"><span class="visuellement-masque">Menu de </span>{{ nom() }}</span>
      <svg class="membre-chevron" aria-hidden="true" viewBox="0 0 12 12" width="12" height="12" fill="none"
           stroke="currentColor" stroke-width="2">
        <path d="M2 4l4 4 4-4" />
      </svg>
    </button>
    <ul #panneau id="menu-membre" class="membre-panneau" [hidden]="!ouvert()">
      <li class="membre-mobile">
        <a routerLink="/annonces" routerLinkActive="actif" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }" (click)="refermer()">Annonces</a>
      </li>
      <li class="membre-mobile">
        <a routerLink="/annonces/nouvelle" routerLinkActive="actif" ariaCurrentWhenActive="page" (click)="refermer()">Publier</a>
      </li>
      <li>
        <a routerLink="/centres-interet" routerLinkActive="actif" ariaCurrentWhenActive="page" (click)="refermer()">Mes centres d’intérêt</a>
      </li>
      <li>
        <a routerLink="/notifications" routerLinkActive="actif" ariaCurrentWhenActive="page" (click)="refermer()">Mes notifications</a>
      </li>
      <li class="membre-sortie">
        <button type="button" (click)="session.deconnecter()">Se déconnecter</button>
      </li>
    </ul>
  `,
  host: {
    class: 'membre',
    '(keydown)': 'touche($event)',
    '(focusout)': 'focusSorti($event)',
    '(document:click)': 'clicPage($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuMembre {
  readonly nom = input.required<string>();

  protected readonly session = inject(SessionService);
  protected readonly ouvert = signal(false);
  protected readonly initiale = computed(() => [...this.nom().trim()][0]?.toLocaleUpperCase('fr') ?? '');

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');
  private readonly panneau = viewChild.required<ElementRef<HTMLElement>>('panneau');

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.ouvert.set(false));
  }

  /** Le focus revient au bouton : l'élément qui l'avait est masqué avec le panneau. */
  protected refermer(): void {
    this.ouvert.set(false);
    this.bouton().nativeElement.focus();
  }

  protected touche(evenement: KeyboardEvent): void {
    if (!this.ouvert()) {
      return;
    }
    if (evenement.key === 'Escape') {
      this.refermer();
      return;
    }
    const elements = this.elements();
    const rang = elements.indexOf(document.activeElement as HTMLElement);
    const cibles: Record<string, number> = {
      ArrowDown: (rang + 1) % elements.length,
      ArrowUp: rang <= 0 ? elements.length - 1 : rang - 1,
      Home: 0,
      End: elements.length - 1,
    };
    const cible = cibles[evenement.key];
    if (cible !== undefined) {
      evenement.preventDefault();
      elements[cible].focus();
    }
  }

  /** Sans cible (clic dans le vide, changement de fenêtre), on ne sait pas où va le focus : clicPage s'en charge. */
  protected focusSorti(evenement: FocusEvent): void {
    if (evenement.relatedTarget && !this.contient(evenement.relatedTarget)) {
      this.ouvert.set(false);
    }
  }

  protected clicPage(evenement: Event): void {
    if (!this.contient(evenement.target)) {
      this.ouvert.set(false);
    }
  }

  private contient(cible: EventTarget | null): boolean {
    return cible instanceof Node && this.hote.nativeElement.contains(cible);
  }

  /** Liens et boutons affichés : sur ordinateur, « Annonces » et « Publier » sont dans la barre, masqués ici. */
  private elements(): HTMLElement[] {
    return [...this.panneau().nativeElement.querySelectorAll<HTMLElement>('a, button')].filter(
      (e) => e.checkVisibility?.() ?? true,
    );
  }
}
