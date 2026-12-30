// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import App from '../../src/App.svelte';
import { TEXTES } from '../../src/ui/textes';
import { stockageMemoire } from './memoire';

describe('page d’accueil', () => {
  it('les trois jeux d’abord, puis chaque écran, qui y revient', async () => {
    render(App, { stockage: stockageMemoire() });
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Fretmap');
    for (const jeu of [/Les Gardiens du manche/, /Néon Drive/, /Ciel de cordes/])
      expect(screen.getByRole('button', { name: jeu })).toBeTruthy();
    // Pas encore de partie : rien à exporter.
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Exporter le journal des jeux' }).disabled).toBe(true);
    // L'ancienne page n'est documentée que dans le README : aucun lien n'y mène.
    expect(screen.queryByText(TEXTES.mode1.titre)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    for (const [bouton, titre, sortie] of [
      [/^Jouer les notes/, TEXTES.mode2.titre, TEXTES.arreter],
      [/^Accordeur/, TEXTES.accordeur.titre, TEXTES.arreter],
      ['Voir mes statistiques', TEXTES.statistiques.titre, TEXTES.retour],
      ['Réglages', TEXTES.reglages.titre, TEXTES.retour],
    ] as const) {
      await fireEvent.click(await screen.findByRole('button', { name: bouton }));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(titre);
      await fireEvent.click(screen.getByRole('button', { name: sortie }));
      expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Fretmap');
    }
  });
});

describe('ancienne page d’accueil (?ancien)', () => {
  it('affiche le titre, le niveau et les cinq entrées de la spec §7', () => {
    render(App, { stockage: stockageMemoire(), ancien: true });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TEXTES.titre);
    expect(screen.getByText(TEXTES.niveauxAtteints(1, TEXTES.difficultes.normal, 1))).toBeTruthy();
    const boutons = screen.getAllByRole('button');
    expect(boutons.map((b) => b.querySelector('.titre')?.textContent)).toEqual([
      'Mode 1',
      'Mode 2',
      'Accordeur',
      'Statistiques',
      'Réglages',
    ]);
    expect(boutons.every((b) => !(b as HTMLButtonElement).disabled)).toBe(true);
  });

  it('propose le lien vers le POC, publié sous ./poc/', () => {
    render(App, { stockage: stockageMemoire(), ancien: true });
    expect(screen.getByRole('link').getAttribute('href')).toBe('./poc/');
  });

  it('ouvre chaque écran puis revient à l’accueil', async () => {
    render(App, { stockage: stockageMemoire(), ancien: true });
    const ecrans = [
      { titre: 'Mode 1', h1: TEXTES.mode1.titre, sortie: TEXTES.retour },
      { titre: TEXTES.mode2.titre, sortie: TEXTES.arreter },
      { titre: TEXTES.accordeur.titre, sortie: TEXTES.arreter },
      { titre: TEXTES.statistiques.titre, sortie: TEXTES.retour },
      { titre: TEXTES.reglages.titre, sortie: TEXTES.retour },
    ];
    for (const { titre, h1 = titre, sortie } of ecrans) {
      await fireEvent.click(screen.getByText(titre, { selector: '.titre' }));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(h1);
      await fireEvent.click(screen.getByRole('button', { name: sortie }));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TEXTES.titre);
    }
  });

  it('statistiques : un tableau par mode', async () => {
    render(App, { stockage: stockageMemoire(), ancien: true });
    await fireEvent.click(screen.getByText(TEXTES.statistiques.titre, { selector: '.titre' }));
    expect(screen.getByText(TEXTES.statistiques.aucune(1))).toBeTruthy();
    expect(screen.getByText(TEXTES.statistiques.aucune(2))).toBeTruthy();
  });
});
