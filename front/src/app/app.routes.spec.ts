import { routes } from './app.routes';
import { connexionGuard } from './compte/connexion.guard';
import { Statut } from './statut/statut';

// ADR 0030 : lecture publique des annonces ; publication, centres d'intérêt et notifications réservés aux membres.
describe('routes', () => {
  const route = (chemin: string) => routes.find((r) => r.path === chemin);

  it.each(['', 'annonces', 'statut'])('« /%s » est ouverte à tous', (chemin) => {
    expect(route(chemin)).toBeDefined();
    expect(route(chemin)?.canActivate ?? []).toEqual([]);
  });

  it.each(['annonces/nouvelle', 'centres-interet', 'notifications'])('« /%s » est réservée aux membres', (chemin) => {
    expect(route(chemin)?.canActivate).toEqual([connexionGuard]);
  });

  it('« /statut » affiche la page de statut', () => {
    expect(route('statut')?.component).toBe(Statut);
  });
});
