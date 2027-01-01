// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App.svelte';
import { NOMS_ANGLAIS } from '../../src/jeux/duel/noms';
import { COMBATS, MONDES } from '../../src/jeux/duel/regles';
import { definirLangue, langueDuNavigateur } from '../../src/langue';
import { nomAffiche, nomSurDeuxLignes } from '../../src/music/notation';
import { CLE_LANGUE, CLE_STOCKAGE } from '../../src/progression/stockage';
import { stockageMemoire } from './memoire';

afterEach(() => {
  definirLangue('fr');
  vi.restoreAllMocks();
});

describe('choix de la langue', () => {
  it('le bouton de l’accueil traduit la page, les autres écrans, et le choix est gardé', async () => {
    const stockage = stockageMemoire();
    const { unmount } = render(App, { stockage });
    expect((await screen.findByRole('button', { name: 'Français' })).getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByRole('button', { name: 'English' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /Guardians of the Fretboard/ })).toBeTruthy();
    for (const [bouton, titre, sortie] of [
      [/^Play the notes/, 'Mode 2', 'Stop'],
      [/^Tuner/, 'Tuner', 'Stop'],
      ['See my statistics', 'Statistics', 'Back'],
      ['Settings', 'Settings', 'Back'],
    ] as const) {
      await fireEvent.click(await screen.findByRole('button', { name: bouton }));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(titre);
      await fireEvent.click(screen.getByRole('button', { name: sortie }));
    }
    await screen.findByRole('button', { name: 'Settings' });
    unmount();

    expect(stockage.donnees[CLE_LANGUE]).toBe('en');
    expect(stockage.donnees[CLE_STOCKAGE] ?? '').not.toContain('langue');
    render(App, { stockage });
    await fireEvent.click(await screen.findByRole('button', { name: 'Français' }));
    expect(screen.getByRole('button', { name: /Les Gardiens du manche/ })).toBeTruthy();
    expect(document.documentElement.lang).toBe('fr');
  });

  it('une langue inconnue dans le stockage donne celle du navigateur', async () => {
    render(App, { stockage: stockageMemoire({ [CLE_LANGUE]: 'de' }) });
    expect(await screen.findByRole('button', { name: /Les Gardiens du manche/ })).toBeTruthy();
  });

  it('langue du navigateur : la première des deux que le site parle, l’anglais sinon', () => {
    expect(langueDuNavigateur(['fr-CA', 'en'])).toBe('fr');
    expect(langueDuNavigateur(['de-CH', 'fr-CH', 'en'])).toBe('fr');
    expect(langueDuNavigateur(['en-US', 'fr'])).toBe('en');
    expect(langueDuNavigateur(['es-ES'])).toBe('en');
    expect(langueDuNavigateur([])).toBe('en');
  });

  it('navigateur non francophone : anglais à la première visite, mais le français choisi est gardé', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es-ES']);
    const { unmount } = render(App, { stockage: stockageMemoire() });
    expect(await screen.findByRole('button', { name: /Guardians of the Fretboard/ })).toBeTruthy();
    unmount();
    render(App, { stockage: stockageMemoire({ [CLE_LANGUE]: 'fr' }) });
    expect(await screen.findByRole('button', { name: /Les Gardiens du manche/ })).toBeTruthy();
  });

  it('en anglais, « les deux » met la lettre en avant ; les autres notations ne changent pas', () => {
    definirLangue('en');
    expect(nomAffiche('E', 'les-deux', 2)).toBe('E2 (Mi2)');
    expect(nomSurDeuxLignes('E', 'les-deux')).toEqual({ haut: 'E', bas: 'Mi' });
    expect(nomAffiche('E', 'francaise')).toBe('Mi');
  });

  it('chaque monde et chaque monstre a son nom anglais', () => {
    for (const { nom } of [...MONDES, ...COMBATS]) expect(NOMS_ANGLAIS[nom], nom).toBeTruthy();
  });
});
