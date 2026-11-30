import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { EtatSession, SessionService } from '../compte/session.service';
import { Statut } from './statut';

// Page de démonstration, sans lien dans le menu : versions en ligne (SQ-03) et compte connecté (SQ-06).
describe('Statut', () => {
  it('regroupe « Versions en ligne » et « Mon compte » sous un titre de page', async () => {
    TestBed.configureTestingModule({
      imports: [Statut],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: { etat: signal<EtatSession>({ etat: 'deconnecte' }) } },
      ],
    });
    const fixture = TestBed.createComponent(Statut);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;

    expect([...page.querySelectorAll('h1')].map((t) => t.textContent)).toEqual(['Statut']);
    expect([...page.querySelectorAll('h2')].map((t) => t.textContent)).toEqual(['Versions en ligne', 'Mon compte']);
  });
});
