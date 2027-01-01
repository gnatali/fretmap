import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

// Les bonnes réponses portent `data-bonne` ; le reste se joue comme au doigt.
const erreurs: string[] = [];
test.beforeEach(({ page }) => {
  erreurs.length = 0;
  page.on('pageerror', (e) => erreurs.push(e.message));
});
test.afterEach(() => expect(erreurs).toEqual([]));

/** Ouvre un jeu depuis l'accueil de l'application. */
async function ouvrir(page: Page, jeu: RegExp): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: jeu }).click();
}
const DUEL = /Les Gardiens du manche/;
const COURSE = /Néon Drive/;
const CIEL = /Ciel de cordes/;

/** Joue juste jusqu'à l'écran de résultat. */
async function gagner(page: Page, bonne: string): Promise<void> {
  await expect(async () => {
    const cible = page.locator(bonne).first();
    if (await cible.count()) await cible.dispatchEvent('pointerdown', {}, { timeout: 300 }).catch(() => {});
    await expect(page.getByRole('dialog', { name: 'Résultat' })).toBeVisible({ timeout: 60 });
  }).toPass({ intervals: [50], timeout: 25_000 });
}

test('duel : gagner le premier combat ouvre le deuxième', async ({ page }) => {
  await ouvrir(page, DUEL);
  await expect(page.getByRole('button', { name: 'Médiatroll, verrouillé' })).toBeDisabled();
  await page.getByRole('button', { name: 'Combattre Croche-patte' }).click();
  await gagner(page, '.case[data-bonne]');
  await expect(page.getByRole('heading', { name: 'Croche-patte est vaincu !' })).toBeVisible();
  await expect(page.getByRole('img', { name: '3 étoiles sur 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Retour à la carte' }).click();
  await expect(page.getByRole('button', { name: 'Combattre Médiatroll' })).toBeEnabled();
  await ouvrir(page, DUEL);
  await expect(page.getByRole('button', { name: 'Combattre Médiatroll' })).toBeEnabled();

  // Journal des réponses, statistiques et accueil de l'application.
  await page.getByRole('button', { name: 'Accueil' }).click();
  const telechargement = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter le journal des jeux' }).click();
  const fichier = await telechargement;
  expect(fichier.suggestedFilename()).toMatch(/^journal-jeux-\d{8}-\d{4}\.json$/);
  const journal = JSON.parse(await readFile((await fichier.path())!, 'utf8'));
  expect(journal.parties).toHaveLength(1);
  expect(journal.parties[0]).toMatchObject({ jeu: 'duel', resume: { victoire: true, etoiles: 3 } });
  const nombre = journal.parties[0].reponses.length;
  await expect(page.getByText('Gardiens vaincus : 1 sur 12')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mes statistiques' }).click();
  await expect(page.getByRole('region', { name: /^Mode 1/ }).getByText(`${nombre} réponses`)).toBeVisible();
});

test('duel : une mauvaise case dit la note touchée, la pause arrête le temps', async ({ page }) => {
  await ouvrir(page, DUEL);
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

/** Ouvre tous les combats, comme si chacun avait été gagné. */
async function toutOuvrir(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const duel = Object.fromEntries([1, 2, 3].flatMap((m) => [1, 2, 3, 4].map((c) => [`${m}-${c}`, 1])));
    if (!localStorage.getItem('fretmap.v1'))
      localStorage.setItem('fretmap.v1', JSON.stringify({ version: 5, jeux: { duel } }));
  });
}

test('boss : il joue son air, change de zone, et se gagne en reprenant la mélodie', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await toutOuvrir(page);
  await ouvrir(page, DUEL);
  await page.getByRole('button', { name: 'Combattre Le Maestro' }).click();
  await expect(page.getByText('Dans l’antre du roi de la montagne')).toBeVisible();
  await page.getByRole('button', { name: 'Passer' }).click();
  await expect(page.getByText('Refrain 1 sur 3, cases 0 à 4')).toBeVisible();
  await expect(page.locator('.case[data-bonne]')).toHaveCount(1);
  const derniere = (await page.locator('.case').last().boundingBox())!;
  expect(derniere.height).toBeGreaterThanOrEqual(44);
  expect(derniere.y + derniere.height).toBeLessThanOrEqual(640);
  expect(await page.locator('.demande').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);

  // Chaque note tient sur ses deux lignes.
  for (const note of await page.locator('.demande .note').all())
    expect((await note.boundingBox())!.height).toBeLessThanOrEqual(74);

  const phases = new Set<string>();
  await expect(async () => {
    const cible = page.locator('.case[data-bonne]').first();
    if (await cible.count()) await cible.dispatchEvent('pointerdown', {}, { timeout: 300 }).catch(() => {});
    phases.add((await page.locator('.phase').innerText()).split('\n')[0]!);
    await expect(page.getByRole('dialog', { name: 'Résultat' })).toBeVisible({ timeout: 30 });
  }).toPass({ intervals: [30], timeout: 45_000 });
  for (const phase of [
    'Couplet : il attaque, cases 0 à 4',
    'Refrain 2 sur 3, cases 5 à 8',
    'Refrain 3 sur 3, cases 9 à 12',
  ])
    expect([...phases]).toContain(phase);
  await expect(page.getByRole('heading', { name: 'Le Maestro est vaincu !' })).toBeVisible();
  await expect(page.getByText(/Tu as joué « Dans l’antre du roi de la montagne », de Grieg/)).toBeVisible();
});

test('course : une bonne porte rapporte, trois chocs finissent la course', async ({ page }) => {
  await ouvrir(page, COURSE);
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
  await ouvrir(page, CIEL);
  await expect(page.getByRole('button', { name: 'Constellation de Do#, verrouillée' })).toBeDisabled();
  await page.getByRole('button', { name: 'Constellation de Do', exact: true }).click();
  // Étoiles qui sonnent à la fin, dans l'ordre.
  await page.evaluate(() => {
    const sonnees: string[] = [];
    Object.assign(window, { sonnees });
    new MutationObserver((ms) => {
      for (const { target } of ms) {
        const { classList, dataset } = target as HTMLElement;
        const cle = `${dataset.corde}-${dataset.case}`;
        if (classList.contains('sonne') && !sonnees.includes(cle)) sonnees.push(cle);
      }
    }).observe(document.querySelector('.grille')!, { subtree: true, attributeFilter: ['class'] });
  });
  await gagner(page, '.case[data-bonne]');
  await expect(page.getByRole('heading', { name: 'La constellation de Do brille' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { sonnees: string[] }).sonnees)).toEqual([
    '6-8',
    '5-3',
    '4-10',
    '3-5',
    '2-1',
    '1-8',
  ]);
  await page.getByRole('button', { name: 'Album' }).click();
  await expect(page.getByRole('img', { name: '3 étoiles sur 3' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Accueil' }).click();
  await expect(page.getByText('1 sur 3')).toBeVisible();
  await expect(page.getByText('Constellations : 1 sur 12')).toBeVisible();
});

test('page d’accueil : rien ne déborde, les autres écrans y reviennent', async ({ page }) => {
  for (const largeur of [412, 360]) {
    await page.setViewportSize({ width: largeur, height: 800 });
    await page.goto('/');
    for (const nom of [/^Jouer les notes/, /^Accordeur/, 'Voir mes statistiques', 'Réglages']) {
      await expect(page.getByRole('heading', { level: 1, name: 'Fretmap' })).toBeVisible();
      expect(await page.locator('.jeux').evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(largeur);
      await page.getByRole('button', { name: nom }).click();
      await page.getByRole('button', { name: /^(Arrêter|Retour)$/ }).click();
    }
  }
});

test('rien ne déborde à 360 px, et les cases restent assez grandes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (const [jeu, bouton] of [
    [DUEL, 'Combattre Croche-patte'],
    [COURSE, 'Démarrer'],
    [CIEL, 'Constellation de Do'],
  ] as const) {
    await ouvrir(page, jeu);
    const large = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await large()).toBeLessThanOrEqual(360);
    await page.getByRole('button', { name: bouton, exact: true }).click();
    expect(await large()).toBeLessThanOrEqual(360);
    const cibles = page.locator(jeu === COURSE ? '.voie' : '.case');
    const boite = (await cibles.last().boundingBox())!;
    expect(boite.width).toBeGreaterThanOrEqual(44);
    expect(boite.height).toBeGreaterThanOrEqual(jeu === CIEL ? 36 : 44);
    expect(boite.y + boite.height).toBeLessThanOrEqual(640);
  }
});
