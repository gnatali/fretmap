import { expect, test, type Page } from '@playwright/test';

// Les bonnes réponses portent `data-bonne` ; le reste se joue comme au doigt.
const erreurs: string[] = [];
test.beforeEach(({ page }) => {
  erreurs.length = 0;
  page.on('pageerror', (e) => erreurs.push(e.message));
});
test.afterEach(() => expect(erreurs).toEqual([]));

/** Joue juste jusqu'à l'écran de résultat. */
async function gagner(page: Page, bonne: string): Promise<void> {
  await expect(async () => {
    const cible = page.locator(bonne).first();
    if (await cible.count()) await cible.dispatchEvent('pointerdown', {}, { timeout: 300 }).catch(() => {});
    await expect(page.getByRole('dialog', { name: 'Résultat' })).toBeVisible({ timeout: 60 });
  }).toPass({ intervals: [50], timeout: 25_000 });
}

test('duel : gagner le premier combat ouvre le deuxième', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Les Gardiens du manche/ }).click();
  await expect(page.getByRole('button', { name: 'Médiatroll, verrouillé' })).toBeDisabled();
  await page.getByRole('button', { name: 'Combattre Croche-patte' }).click();
  await gagner(page, '.case[data-bonne]');
  await expect(page.getByRole('heading', { name: 'Croche-patte est vaincu !' })).toBeVisible();
  await expect(page.getByRole('img', { name: '3 étoiles sur 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Retour à la carte' }).click();
  await expect(page.getByRole('button', { name: 'Combattre Médiatroll' })).toBeEnabled();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Combattre Médiatroll' })).toBeEnabled();
});

test('duel : une mauvaise case dit la note touchée, la pause arrête le temps', async ({ page }) => {
  await page.goto('/#duel');
  await page.getByRole('button', { name: 'Combattre Croche-patte' }).click();
  await expect(page.locator('.case[data-bonne]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Corde 1, case 1' }).click();
  await expect(page.getByRole('button', { name: 'Corde 1, case 1' })).toHaveText('Fa');
  await page.getByRole('button', { name: 'Pause' }).click();
  const temps = () => page.locator('.temps i').evaluate((e) => e.style.transform);
  const avant = await temps();
  await page.waitForTimeout(500);
  expect(await temps()).toBe(avant);
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await expect.poll(temps).not.toBe(avant);
});

test('course : une bonne porte rapporte, trois chocs finissent la course', async ({ page }) => {
  await page.goto('/#route');
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.locator('.voie[data-bonne]').click();
  await expect(page.locator('.score')).not.toHaveText('0');
  await expect(async () => {
    const fausse = page.locator('.voie:not([data-bonne]):has(b)').first();
    if (await fausse.count()) await fausse.dispatchEvent('pointerdown', {}, { timeout: 300 }).catch(() => {});
    await expect(page.getByRole('dialog', { name: 'Résultat' })).toBeVisible({ timeout: 100 });
  }).toPass({ intervals: [100], timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Nouveau record !' })).toBeVisible();
  await expect(page.getByText(/À revoir/)).toBeVisible();
});

test('constellations : allumer Do, le retrouver dans l’album et le défi du jour', async ({ page }) => {
  await page.goto('/#ciel');
  await expect(page.getByRole('button', { name: 'Constellation de Do#, verrouillée' })).toBeDisabled();
  await page.getByRole('button', { name: 'Constellation de Do', exact: true }).click();
  await gagner(page, '.case[data-bonne]');
  await expect(page.getByRole('heading', { name: 'La constellation de Do brille' })).toBeVisible();
  await page.getByRole('button', { name: 'Album' }).click();
  await expect(page.getByRole('img', { name: '3 étoiles sur 3' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Accueil' }).click();
  await expect(page.getByText('1 sur 3')).toBeVisible();
  await expect(page.getByText('Constellations : 1 sur 12')).toBeVisible();
});

test('rien ne déborde à 360 px, et les cases restent assez grandes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (const [ecran, bouton] of [
    ['duel', 'Combattre Croche-patte'],
    ['route', 'Démarrer'],
    ['ciel', 'Constellation de Do'],
  ]) {
    await page.goto(`/#${ecran}`);
    const large = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await large()).toBeLessThanOrEqual(360);
    await page.getByRole('button', { name: bouton!, exact: true }).click();
    expect(await large()).toBeLessThanOrEqual(360);
    const cibles = page.locator(ecran === 'route' ? '.voie' : '.case');
    const boite = (await cibles.last().boundingBox())!;
    expect(boite.width).toBeGreaterThanOrEqual(44);
    expect(boite.height).toBeGreaterThanOrEqual(ecran === 'ciel' ? 36 : 44);
    expect(boite.y + boite.height).toBeLessThanOrEqual(640);
  }
});
