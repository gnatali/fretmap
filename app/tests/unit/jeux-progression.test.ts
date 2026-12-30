import { describe, expect, it } from 'vitest';
import {
  BONUS_DEFI,
  finirPartie,
  lireProgressionJeux,
  progressionNeuve,
  rangDe,
  serieEnCours,
} from '../../src/jeux/commun/progression';

const le = (jour: number, heure = 12) => new Date(2027, 0, jour, heure);

describe('progression', () => {
  it('compte un jour par jour joué, pardonne un jour manqué, pas deux', () => {
    const p = progressionNeuve();
    expect(finirPartie(p, 'duel', 10, le(1)).serie).toBe(1);
    expect(finirPartie(p, 'duel', 10, le(1, 23)).serie).toBe(1);
    expect(finirPartie(p, 'duel', 10, le(2, 0)).serie).toBe(2);
    expect(finirPartie(p, 'duel', 10, le(4)).serie).toBe(3);
    expect(serieEnCours(p, le(6))).toBe(3);
    expect(serieEnCours(p, le(7))).toBe(0);
    expect(finirPartie(p, 'duel', 10, le(7)).serie).toBe(1);
  });
  it('donne le bonus du défi une seule fois par jour', () => {
    const p = progressionNeuve();
    finirPartie(p, 'duel', 10, le(1));
    finirPartie(p, 'route', 10, le(1));
    expect(finirPartie(p, 'ciel', 10, le(1)).defiReussi).toBe(true);
    expect(finirPartie(p, 'ciel', 10, le(1)).defiReussi).toBe(false);
    expect(p.points).toBe(40 + BONUS_DEFI);
    finirPartie(p, 'duel', 0, le(2));
    expect(p.defi.faits).toEqual(['duel']);
  });
  it('donne un rang selon les points', () => {
    expect(rangDe(0)).toMatchObject({ nom: 'Gratteur du dimanche', suivant: 500, part: 0 });
    expect(rangDe(500).nom).toBe('Apprenti');
    expect(rangDe(1e6)).toMatchObject({ nom: 'Légende du manche', suivant: null });
  });
  it('se relit telle quelle après un passage par le JSON', () => {
    const p = progressionNeuve();
    finirPartie(p, 'duel', 42, le(1));
    p.duel = { '1-1': 3, '1-1#': 1 };
    p.route = { record: 1200, secteur: 3 };
    p.ciel = { 'C#': { etoiles: 2, aRevoirMs: 5 } };
    p.maitrise['placer:6-12'] = { boite: 2, aRevoirMs: 1000, essais: 4, justes: 3 };
    p.son = false;
    expect(lireProgressionJeux(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it('remplace chaque champ absent ou invalide par sa valeur neuve, sans perdre les autres', () => {
    for (const vide of [undefined, null, 'oups', [], {}]) expect(lireProgressionJeux(vide)).toEqual(progressionNeuve());
    const p = lireProgressionJeux({
      maitrise: {
        'placer:7-1': { boite: 1, aRevoirMs: 0, essais: 1, justes: 1 },
        'nommer:1-3': { boite: 99, aRevoirMs: 'x', essais: 2, justes: 5 },
      },
      duel: { '1-1': 9, '1-2': 2, '9-9': 3 },
      route: { record: -5, secteur: 0 },
      ciel: { H: { etoiles: 3 }, C: { etoiles: 3 } },
      defi: { jour: '2027-01-01', faits: ['duel', 'echecs'] },
      points: 70,
    });
    expect(p).toEqual({
      ...progressionNeuve(),
      maitrise: { 'nommer:1-3': { boite: 0, aRevoirMs: 0, essais: 2, justes: 0 } },
      duel: { '1-1': 0, '1-2': 2 },
      ciel: { C: { etoiles: 3, aRevoirMs: 0 } },
      defi: { jour: '2027-01-01', faits: ['duel'] },
      points: 70,
    });
  });
});
