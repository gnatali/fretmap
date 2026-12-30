// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import App from '../../src/App.svelte';
import { TEXTES } from '../../src/ui/textes';
import { stockageMemoire } from './memoire';

describe('accueil', () => {
  it('affiche le titre, le niveau et les cinq entrées de la spec §7', () => {
    render(App, { stockage: stockageMemoire() });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TEXTES.titre);
    expect(screen.getByText(TEXTES.niveauxAtteints(0, 12, 1))).toBeTruthy();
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
    render(App, { stockage: stockageMemoire() });
    expect(screen.getByRole('link').getAttribute('href')).toBe('./poc/');
  });

  it('ouvre chaque écran puis revient à l’accueil', async () => {
    render(App, { stockage: stockageMemoire() });
    const ecrans = [
      { titre: TEXTES.mode2.titre, sortie: TEXTES.arreter },
      { titre: TEXTES.accordeur.titre, sortie: TEXTES.arreter },
      { titre: TEXTES.statistiques.titre, sortie: TEXTES.retour },
      { titre: TEXTES.reglages.titre, sortie: TEXTES.retour },
    ];
    for (const { titre, sortie } of ecrans) {
      await fireEvent.click(screen.getByText(titre, { selector: '.titre' }));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(titre);
      await fireEvent.click(screen.getByRole('button', { name: sortie }));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TEXTES.titre);
    }
  });

  it('mode 1 : les trois jeux et « Notes qui tombent », avec retour à chaque étape', async () => {
    render(App, { stockage: stockageMemoire() });
    await fireEvent.click(screen.getByText('Mode 1', { selector: '.titre' }));
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Mode 1');
    for (const jeu of [/Les Gardiens du manche/, /Néon Drive/, /Ciel de cordes/])
      expect(screen.getByRole('button', { name: jeu })).toBeTruthy();
    // Pas encore de partie : rien à exporter.
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Exporter le journal des jeux' }).disabled).toBe(true);
    await fireEvent.click(screen.getByRole('button', { name: TEXTES.mode1.titre }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TEXTES.mode1.titre);
    await fireEvent.click(screen.getByRole('button', { name: TEXTES.retour }));
    await fireEvent.click(await screen.findByRole('button', { name: 'Retour à l’accueil' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(TEXTES.titre);
  });

  it('POC du nouvel accueil : les trois jeux d’abord, chaque écran reste accessible et y revient', async () => {
    render(App, { stockage: stockageMemoire(), nouvelAccueil: true });
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Fretmap');
    expect(screen.queryByRole('button', { name: 'Retour à l’accueil' })).toBeNull();
    expect(screen.queryByRole('button', { name: TEXTES.mode1.titre })).toBeNull();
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

  it('statistiques : un tableau par mode', async () => {
    render(App, { stockage: stockageMemoire() });
    await fireEvent.click(screen.getByText(TEXTES.statistiques.titre, { selector: '.titre' }));
    expect(screen.getByText(TEXTES.statistiques.aucune(1))).toBeTruthy();
    expect(screen.getByText(TEXTES.statistiques.aucune(2))).toBeTruthy();
  });
});
