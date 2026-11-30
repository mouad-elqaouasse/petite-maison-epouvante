import { expect, Page, test } from '@playwright/test';
import { seConnecter, servirLesPhotosFactices, verifierAccessibilite } from './outils';

// Lecture publique (US1a, ADR 0030) et barre commune : un visiteur lit les annonces sans compte ; publier, les centres
// d'intérêt et les notifications restent réservés aux membres. axe-core sur chaque état de la barre.

const barre = (page: Page) => page.locator('header.entete');

test.beforeEach(async ({ context }) => servirLesPhotosFactices(context));

test('Un visiteur lit les annonces sans se connecter', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('La Petite Maison de l’Épouvante');
  await expect(page.getByText('Le lieu de rêve pour frissonner')).toBeVisible();
  // Liste chargée sans jeton : des cartes ou la liste vide, jamais le message d'erreur.
  await expect(page.locator('article.carte, .annonces-vide').first()).toBeVisible();
  await expect(page.getByText('Versions en ligne')).toHaveCount(0);
  await expect(barre(page).getByRole('link')).toHaveText(['La Petite Maison', 'Annonces']);
  await expect(barre(page).getByRole('button')).toHaveText(['Se connecter']);
  await verifierAccessibilite(page, 'accueil-visiteur', info);

  await barre(page).getByRole('link', { name: 'Annonces' }).click();
  await page.waitForURL('**/annonces');
  await expect(page.locator('article.carte, .annonces-vide').first()).toBeVisible();
  await expect(barre(page).getByRole('link', { name: 'Annonces' })).toHaveAttribute('aria-current', 'page');
  await verifierAccessibilite(page, 'liste-visiteur', info);

  await barre(page).getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL(/auth\.epouvante\.menuly-app\.com/);
});

test('Seules la liste et les catégories sont publiques', async ({ request }) => {
  const annonces = await request.get('/api/troc/annonces');
  expect(annonces.status()).toBe(200);
  for (const annonce of await annonces.json()) {
    expect(annonce).not.toHaveProperty('auteurId');
  }
  expect((await request.get('/api/troc/categories')).status()).toBe(200);

  expect((await request.post('/api/troc/annonces', { multipart: { titre: 'Sans compte' } })).status()).toBe(401);
  expect((await request.get('/api/troc/moi')).status()).toBe(401);
  expect((await request.get('/api/notifications')).status()).toBe(401);
  expect((await request.get('/api/notifications/abonnements')).status()).toBe(401);
});

for (const chemin of ['/annonces/nouvelle', '/centres-interet', '/notifications']) {
  test(`Un visiteur est envoyé vers la connexion sur ${chemin}`, async ({ page }) => {
    await page.goto(chemin);
    await page.waitForURL(/auth\.epouvante\.menuly-app\.com/);
  });
}

test('Le menu du membre s’utilise au clavier', async ({ page }, info) => {
  await seConnecter(page, 'e2e-auteur', '/notifications');
  const bouton = barre(page).getByRole('button', { name: 'Menu de e2e-auteur' });
  await expect(bouton).toHaveAttribute('aria-expanded', 'false');

  await bouton.focus();
  await page.keyboard.press('Enter');
  await expect(bouton).toHaveAttribute('aria-expanded', 'true');
  // Sur téléphone, les liens de la barre passent dans le menu.
  const liens = ['Mes centres d’intérêt', 'Mes notifications'];
  const attendus = info.project.name === 'mobile-375' ? ['Annonces', 'Publier', ...liens] : liens;
  await expect(page.locator('#menu-membre').getByRole('link')).toHaveText(attendus);
  await verifierAccessibilite(page, 'menu-ouvert', info);

  // Tab entre dans le menu ; les flèches passent d'un élément au suivant ; Échap referme et rend le focus au bouton.
  await page.keyboard.press('Tab');
  await expect(page.locator('#menu-membre').getByRole('link').first()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(bouton).toHaveAttribute('aria-expanded', 'false');
  await expect(bouton).toBeFocused();

  // Entrée suit le lien choisi.
  await page.keyboard.press('Enter');
  await page.locator('#menu-membre').getByRole('link', { name: 'Mes centres d’intérêt' }).press('Enter');
  await page.waitForURL('**/centres-interet');
  await expect(page.locator('#menu-membre')).toBeHidden();
});

test('La barre ne déborde pas, même à 320 px', async ({ page }) => {
  const deborde = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  await page.goto('/');
  await expect(barre(page).getByRole('button', { name: 'Se connecter' })).toBeVisible();
  expect(await deborde()).toBe(false);
  // Largeur minimale du RGAA (critère 10.11).
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await deborde()).toBe(false);
});

test('Le focus dans la barre ne fait pas remonter la page', async ({ page }) => {
  await page.goto('/');
  await expect(barre(page).getByRole('button', { name: 'Se connecter' })).toBeVisible();
  // Contenu assez haut pour défiler, même sans annonce.
  await page.evaluate(() => document.querySelector('main')!.insertAdjacentHTML('beforeend', '<br>'.repeat(200)));
  await page.evaluate(() => scrollTo(0, 500));
  await expect(barre(page)).toHaveClass(/entete-opaque/);
  await page.keyboard.press('Tab');
  await barre(page).getByRole('link', { name: 'Annonces' }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(barre(page).getByRole('link', { name: 'La Petite Maison' })).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(500);
});

test('La page de statut s’ouvre sans compte et sans lien dans la barre', async ({ page }, info) => {
  await page.goto('/statut');
  await expect(page.getByRole('heading', { name: 'Versions en ligne' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mon compte' })).toBeVisible();
  await expect(page.locator('a[href="/statut"]')).toHaveCount(0);
  await verifierAccessibilite(page, 'statut', info);
});
