import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { App } from './app';
import { EtatSession, SessionService } from './compte/session.service';

@Component({ template: '' })
class Vide {}

// En-tête commun (US1a, us1a-ui) : liens des annonces, nom du membre, déconnexion ; seulement pour un membre connecté.
describe('App (en-tête)', () => {
  const etat = signal<EtatSession>({ etat: 'connecte', nom: 'membre-demo' });
  const session = { etat: etat.asReadonly(), connecter: vi.fn(), deconnecter: vi.fn() };

  beforeEach(() => {
    etat.set({ etat: 'connecte', nom: 'membre-demo' });
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: 'annonces', component: Vide },
          { path: 'annonces/nouvelle', component: Vide },
          { path: 'centres-interet', component: Vide },
          { path: 'notifications', component: Vide },
        ]),
        { provide: SessionService, useValue: session },
      ],
    });
  });

  async function afficher(url = '/annonces') {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('affiche le nom du membre connecté et le bouton de déconnexion', async () => {
    const page = await afficher();

    expect(page.querySelector('.entete-membre')?.textContent).toContain('membre-demo');
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Se déconnecter'))?.click();
    expect(session.deconnecter).toHaveBeenCalled();
  });

  it('marque la page courante avec aria-current, et elle seule', async () => {
    const page = await afficher('/annonces/nouvelle');
    const courants = [...page.querySelectorAll('.entete-liens a[aria-current="page"]')].map((a) => a.textContent?.trim());

    expect(courants).toEqual(['Publier']);
  });

  // US2 : lien vers « Mes centres d'intérêt ».
  it('mène à « Mes centres d’intérêt », marqué comme page courante', async () => {
    const page = await afficher('/centres-interet');
    const lien = [...page.querySelectorAll('nav a')].find((a) => a.textContent?.trim() === 'Mes centres d’intérêt');

    expect(lien?.getAttribute('href')).toBe('/centres-interet');
    expect(lien?.getAttribute('aria-current')).toBe('page');
  });

  // US3 : lien vers « Mes notifications », sans compteur (il arrive avec le marquage « lue », US4).
  it('mène à « Mes notifications », sans compteur, marqué comme page courante', async () => {
    const page = await afficher('/notifications');
    const lien = [...page.querySelectorAll('nav a')].find((a) => a.getAttribute('href') === '/notifications');

    expect(lien?.textContent?.trim()).toBe('Mes notifications');
    expect(lien?.getAttribute('aria-current')).toBe('page');
  });

  it('non connecté : seulement le logo, « Annonces » et « Se connecter »', async () => {
    etat.set({ etat: 'deconnecte' });
    const page = await afficher();

    const liens = [...page.querySelectorAll('header a')];
    expect(liens.map((a) => a.textContent?.trim())).toEqual(['La Petite Maison', 'Annonces']);
    const boutons = [...page.querySelectorAll<HTMLButtonElement>('header button')];
    expect(boutons.map((b) => b.textContent?.trim())).toEqual(['Se connecter']);
    boutons[0].click();
    expect(session.connecter).toHaveBeenCalled();
  });

  it('serveur de connexion injoignable : « Se connecter » reste proposé', async () => {
    etat.set({ etat: 'erreur' });
    const page = await afficher();

    expect(page.querySelector('header button')?.textContent?.trim()).toBe('Se connecter');
  });

  it('vérification de la session : ni « Se connecter » ni compte, pour éviter un clignotement', async () => {
    etat.set({ etat: 'verification' });
    const page = await afficher();

    expect(page.querySelector('header button')).toBeNull();
    expect(page.querySelector('header a[href="/annonces"]')).not.toBeNull();
  });

  it('barre transparente en haut de page, opaque au défilement', async () => {
    const page = await afficher();
    const barre = page.querySelector('header') as HTMLElement;
    const defiler = async (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      window.dispatchEvent(new Event('scroll'));
      await new Promise((suite) => setTimeout(suite, 50));
    };
    expect(barre.classList).not.toContain('entete-opaque');

    await defiler(120);
    expect(barre.classList).toContain('entete-opaque');

    await defiler(0);
    expect(barre.classList).not.toContain('entete-opaque');
  });
});
