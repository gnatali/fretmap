import { expect, test } from '@playwright/test';

test('installation : manifeste valide, icônes aux bonnes tailles', async ({ page }) => {
  await page.goto('/');
  const cdp = await page.context().newCDPSession(page);
  const { errors, data } = await cdp.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  const manifeste = JSON.parse(data!);
  expect(manifeste).toMatchObject({ name: 'Fretmap', display: 'standalone' });
  for (const { src, sizes } of manifeste.icons) {
    const taille = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, src);
    expect(taille).toBe(sizes);
  }
});

test('hors ligne : l’application s’ouvre et un jeu démarre, les autres pages ne sont pas interceptées', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'fretmap' })).toBeVisible();
  await page.getByRole('button', { name: /^Mode 1/ }).click();
  await page.getByRole('button', { name: /Les Gardiens du manche/ }).click();
  await expect(page.getByRole('button', { name: 'Combattre Croche-patte' })).toBeVisible();
  // Les polices des jeux viennent aussi du cache.
  const polices = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'error').length;
  });
  expect(polices).toBe(0);
  await expect(page.goto('/poc/')).rejects.toThrow(/ERR_INTERNET_DISCONNECTED/);
});
