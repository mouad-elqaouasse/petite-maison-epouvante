import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Accueil } from './accueil';

// Accueil public (US1a, ADR 0030) : titre, accroche (docs/sujet/contexte.md §1), puis directement les annonces.
describe('Accueil', () => {
  async function afficher() {
    TestBed.configureTestingModule({
      imports: [Accueil],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(Accueil);
    await fixture.whenStable();
    return fixture;
  }

  it('affiche le titre, l’accroche et les annonces', async () => {
    const fixture = await afficher();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/troc/annonces').flush([
      {
        id: 'a1',
        titre: 'Figurine Chucky 1988',
        description: null,
        categorie: 'Figurines',
        type: 'ECHANGE',
        statut: 'PUBLIEE',
        photoUrl: 'https://photos.invalid/x',
        creeLe: '2026-11-05T10:15:30Z',
      },
    ]);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.querySelector('h1')?.textContent).toBe('La Petite Maison de l’Épouvante');
    expect(page.querySelector('.accroche')?.textContent).toBe('Le lieu de rêve pour frissonner');
    expect(page.querySelector('article h2')?.textContent).toContain('Figurine Chucky 1988');
    http.verify();
  });

  it('ne montre plus les versions ni le compte, et ne les lit pas', async () => {
    const fixture = await afficher();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.querySelector('app-versions')).toBeNull();
    expect(page.querySelector('app-compte')).toBeNull();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/troc/annonces');
    http.verify();
  });
});
