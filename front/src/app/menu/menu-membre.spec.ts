import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { EtatSession, SessionService } from '../compte/session.service';
import { MenuMembre } from './menu-membre';

@Component({ template: '' })
class Vide {}

// Menu du membre : bouton (initiale et nom) qui déplie des liens (motif « disclosure », sans role="menu").
describe('MenuMembre', () => {
  const session = { etat: signal<EtatSession>({ etat: 'connecte', nom: 'élodie' }), deconnecter: vi.fn() };
  let page: HTMLElement;
  let stable: () => Promise<unknown>;

  beforeEach(async () => {
    session.deconnecter.mockReset();
    TestBed.configureTestingModule({
      imports: [MenuMembre],
      providers: [provideRouter([{ path: '**', component: Vide }]), { provide: SessionService, useValue: session }],
    });
    const fixture = TestBed.createComponent(MenuMembre);
    fixture.componentRef.setInput('nom', 'élodie');
    page = fixture.nativeElement;
    document.body.appendChild(page);
    stable = () => fixture.whenStable();
    await stable();
  });

  afterEach(() => page.remove());

  const bouton = () => page.querySelector('.membre-bouton') as HTMLButtonElement;
  const panneau = () => page.querySelector('.membre-panneau') as HTMLElement;
  const elements = () => [...panneau().querySelectorAll<HTMLElement>('a, button')];
  const ouvrir = async () => {
    bouton().focus();
    bouton().click();
    await stable();
  };
  const touche = async (key: string) => {
    const evenement = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    (document.activeElement ?? page).dispatchEvent(evenement);
    await stable();
    return evenement;
  };
  const ouvert = () => !panneau().hidden && bouton().getAttribute('aria-expanded') === 'true';

  it('fermé au départ ; le bouton porte l’initiale en majuscule et le nom du membre', () => {
    expect(ouvert()).toBe(false);
    expect(bouton().getAttribute('aria-expanded')).toBe('false');
    expect(bouton().getAttribute('aria-controls')).toBe(panneau().id);
    const initiale = bouton().querySelector('.membre-initiale');
    expect(initiale?.textContent?.trim()).toBe('É');
    expect(initiale?.getAttribute('aria-hidden')).toBe('true');
    expect(bouton().querySelector('.entete-membre')?.textContent).toContain('élodie');
  });

  it('ouvert : Mes centres d’intérêt, Mes notifications, Se déconnecter', async () => {
    await ouvrir();

    expect(ouvert()).toBe(true);
    const communs = elements().filter((e) => !e.closest('.membre-mobile'));
    expect(communs.map((e) => e.textContent?.trim())).toEqual(['Mes centres d’intérêt', 'Mes notifications', 'Se déconnecter']);
  });

  it('téléphone : les liens « Annonces » et « Publier » sont aussi dans le menu', () => {
    const mobiles = [...panneau().querySelectorAll('.membre-mobile a')];

    expect(mobiles.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Annonces', '/annonces'],
      ['Publier', '/annonces/nouvelle'],
    ]);
  });

  it('un second clic le referme', async () => {
    await ouvrir();
    bouton().click();
    await stable();

    expect(ouvert()).toBe(false);
  });

  it('Échap le referme et rend le focus au bouton', async () => {
    await ouvrir();
    elements().at(-1)?.focus();
    await touche('Escape');

    expect(ouvert()).toBe(false);
    expect(document.activeElement).toBe(bouton());
  });

  it('les flèches parcourent les éléments, Origine et Fin vont aux extrémités', async () => {
    await ouvrir();
    const bas = await touche('ArrowDown');

    expect(bas.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(elements()[0]);
    await touche('ArrowUp');
    expect(document.activeElement).toBe(elements().at(-1));
    await touche('Home');
    expect(document.activeElement).toBe(elements()[0]);
    await touche('End');
    expect(document.activeElement).toBe(elements().at(-1));
  });

  it('fermé, les flèches gardent leur effet (défilement de la page)', async () => {
    bouton().focus();

    expect((await touche('ArrowDown')).defaultPrevented).toBe(false);
  });

  it('se referme quand le focus en sort', async () => {
    await ouvrir();
    bouton().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    await stable();

    expect(ouvert()).toBe(false);
  });

  it('reste ouvert quand le focus passe d’un élément à l’autre', async () => {
    await ouvrir();
    bouton().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: elements()[0] }));
    await stable();

    expect(ouvert()).toBe(true);
  });

  it('se referme par un clic ailleurs dans la page', async () => {
    await ouvrir();
    document.body.click();
    await stable();

    expect(ouvert()).toBe(false);
  });

  it('se referme quand on change de page', async () => {
    await ouvrir();
    await TestBed.inject(Router).navigateByUrl('/notifications');
    await stable();

    expect(ouvert()).toBe(false);
  });

  it('« Se déconnecter » ferme la session', async () => {
    await ouvrir();
    elements().at(-1)?.click();

    expect(session.deconnecter).toHaveBeenCalledOnce();
  });
});
