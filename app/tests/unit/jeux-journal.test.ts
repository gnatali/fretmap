import { describe, expect, it } from 'vitest';
import {
  Carnet,
  PARTIES_JEUX_GARDEES,
  ajouterPartieJeux,
  chargerJournalJeux,
  exporterJournalJeux,
  nomFichierJournalJeux,
  type PartieJeu,
} from '../../src/jeux/commun/journal';
import { EtatApp } from '../../src/etat.svelte';
import { progressionInitiale } from '../../src/progression/modele';
import { exporterJson, importerJson } from '../../src/progression/stockage';
import { stockageMemoire } from './memoire';

const date = new Date(2026, 11, 30, 19, 5);

describe('journal des jeux', () => {
  it('range une partie une seule fois, avec ses réponses', () => {
    const parties: PartieJeu[] = [];
    const carnet = new Carnet('duel', { combat: '1-1' }, (p) => parties.push(p));
    carnet.noter({ corde: 6, case: 3 }, false, 900.4, 900.4, { corde: 5, case: 3 });
    carnet.noter({ corde: 6, case: 3 }, true, 1500, 599.6, { corde: 6, case: 3 });
    carnet.clore({ victoire: true });
    carnet.clore();
    expect(parties).toHaveLength(1);
    expect(parties[0]).toMatchObject({
      jeu: 'duel',
      reglages: { combat: '1-1' },
      resume: { victoire: true },
      reponses: [
        { tMs: 900, nom: 'G', juste: false, tempsMs: 900, repondu: { corde: 5, case: 3 } },
        { tMs: 1500, nom: 'G', juste: true, tempsMs: 600 },
      ],
    });
  });
  it('ne range pas une partie sans réponse ; sans résumé si elle est quittée', () => {
    const parties: PartieJeu[] = [];
    new Carnet('route', {}, (p) => parties.push(p)).clore();
    expect(parties).toEqual([]);
    const carnet = new Carnet('route', {}, (p) => parties.push(p));
    carnet.noter({ corde: 1, case: 0 }, false, 10, 10, null);
    carnet.clore();
    expect(parties[0]!.resume).toBeNull();
  });
  it('garde les dernières parties, se relit et s’exporte ; illisible ou refusé : journal vide', () => {
    const stockage = stockageMemoire();
    const partie = (n: number): PartieJeu => ({
      jeu: 'ciel',
      debut: String(n),
      reglages: {},
      resume: null,
      reponses: [],
    });
    for (let i = 0; i < PARTIES_JEUX_GARDEES + 2; i++) expect(ajouterPartieJeux(stockage, partie(i))).toBe(true);
    const lues = chargerJournalJeux(stockage);
    expect(lues).toHaveLength(PARTIES_JEUX_GARDEES);
    expect(lues[0]!.debut).toBe('2');
    expect(JSON.parse(exporterJournalJeux(lues, date))).toMatchObject({ format: 'fretmap-jeux-journal', version: 1 });
    expect(nomFichierJournalJeux(date)).toBe('journal-jeux-20261230-1905.json');
    expect(chargerJournalJeux(null)).toEqual([]);
    expect(ajouterPartieJeux(null, partie(1))).toBe(false);
  });
});

describe('jeux dans la progression', () => {
  it('enregistrés, relus au démarrage et compris dans l’export et l’import', () => {
    const stockage = stockageMemoire();
    const etat = new EtatApp(stockage);
    const jeux = progressionInitiale().jeux;
    jeux.duel['1-1'] = 3;
    jeux.points = 230;
    etat.sauverJeux(jeux);
    // Copie : la suite du jeu ne change pas l'état sans `sauverJeux`.
    jeux.points = 999;
    expect(etat.progression.jeux.points).toBe(230);
    const relu = new EtatApp(stockage).progression;
    expect(relu.jeux).toMatchObject({ duel: { '1-1': 3 }, points: 230 });
    expect(importerJson(exporterJson(relu))?.jeux).toEqual(relu.jeux);
  });
});
