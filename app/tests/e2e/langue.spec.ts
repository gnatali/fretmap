import { expect, test } from '@playwright/test';

/** Mots et signes qui trahissent un texte resté en français (les noms de notes et le bouton FR n'en font pas partie). */
const FRANCAIS =
  /[àâçèêîôû«»]|[a-z]é| [:!?%]|\b(le|la|les|une|des|du|et|sur|corde|cordes|notes? justes|jouer|niveau)\b/;

test('en anglais, rien ne reste en français ni ne déborde, et le choix est gardé', async ({ page }) => {
  for (const largeur of [412, 360]) {
    await page.setViewportSize({ width: largeur, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: 'English' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    /** Textes visibles et libellés des lecteurs d'écran. */
    const verifier = async () => {
      const textes = await page.evaluate(() =>
        [document.body.innerText]
          .concat(
            [...document.querySelectorAll('[aria-label]:not([lang="fr"])')].map((e) => e.getAttribute('aria-label')!),
          )
          .join('\n'),
      );
      expect(textes.split('\n').filter((l) => FRANCAIS.test(l))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largeur);
      const jeux = page.locator('.jeux');
      if (await jeux.count()) expect(await jeux.evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(largeur);
    };
    await expect(page.getByRole('button', { name: 'English' })).toBeVisible();
    await verifier();
    const titre = page.getByRole('heading', { level: 1 });
    expect(await titre.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    for (const ecran of [/^Play the notes/, /^Tuner/, 'See my statistics', 'Settings']) {
      await page.getByRole('button', { name: ecran }).click();
      await verifier();
      await page.getByRole('button', { name: /^(Stop|Back)$/ }).click();
    }
    for (const [jeu, depart] of [
      [/Guardians of the Fretboard/, 'Fight Quaverpaw'],
      [/Neon Drive/, 'Start'],
      [/Sky of Strings/, 'C constellation'],
    ] as const) {
      await page.getByRole('button', { name: jeu }).click();
      await verifier();
      await page.getByRole('button', { name: depart, exact: true }).click();
      await page.waitForTimeout(1200);
      await verifier();
      await page.getByRole('button', { name: 'Pause' }).click();
      await verifier();
      await page.getByRole('button', { name: 'Quit game' }).click();
      await page.getByRole('button', { name: 'Home' }).click();
    }
  }
});

test('en anglais, l’écran de fin de chaque jeu est traduit', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: /Sky of Strings/ }).click();
  await page.getByRole('button', { name: 'C constellation', exact: true }).click();
  const fini = page.getByRole('dialog', { name: 'Result' });
  await expect(async () => {
    const cible = page.locator('.case[data-bonne]').first();
    if (await cible.count()) await cible.dispatchEvent('pointerdown', {}, { timeout: 300 }).catch(() => {});
    await expect(fini).toBeVisible({ timeout: 60 });
  }).toPass({ intervals: [50], timeout: 25_000 });
  expect(await fini.innerText()).not.toMatch(FRANCAIS);
  await page.getByRole('button', { name: 'Album' }).click();
  await page.getByRole('button', { name: 'Home' }).click();

  await page.getByRole('button', { name: /Neon Drive/ }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(async () => {
    const fausse = page.locator('.voie:not([data-bonne]):has(b)').first();
    if (await fausse.count()) await fausse.dispatchEvent('pointerdown', {}, { timeout: 300 }).catch(() => {});
    await expect(fini).toBeVisible({ timeout: 100 });
  }).toPass({ intervals: [100], timeout: 25_000 });
  expect(await fini.innerText()).not.toMatch(FRANCAIS);
});

test('en anglais, un combat de boss est traduit', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('fretmap.v1'))
      localStorage.setItem('fretmap.v1', JSON.stringify({ version: 5, jeux: { duel: { '1-3': 1 } } }));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: /Guardians of the Fretboard/ }).click();
  await page.getByRole('button', { name: 'Fight Ampmaw' }).click();
  await expect(page.getByText('Ode to Joy')).toBeVisible();
  expect(await page.locator('.commande').innerText()).not.toMatch(FRANCAIS);
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByText('Chorus 1 of 3, frets 0 to 4')).toBeVisible();
  await expect(page.locator('.case[data-bonne]')).toHaveCount(1);
  expect(await page.locator('.commande').innerText()).not.toMatch(FRANCAIS);
});

test.describe('navigateur en espagnol', () => {
  test.use({ locale: 'es-ES' });
  test('le site s’ouvre en anglais, et le français choisi est gardé', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('button', { name: 'Français' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });
});
