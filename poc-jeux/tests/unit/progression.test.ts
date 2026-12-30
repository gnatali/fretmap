import { describe, expect, it } from 'vitest';
import {
  BONUS_DEFI,
  CLE_STOCKAGE,
  charger,
  enregistrer,
  finirPartie,
  progressionNeuve,
  rangDe,
  serieEnCours,
} from '../../src/commun/progression';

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
  it('se recharge, et repart de zéro si les données sont illisibles ou le stockage refusé', () => {
    const memoire = new Map<string, string>();
    const s = {
      getItem: (k: string) => memoire.get(k) ?? null,
      setItem: (k: string, v: string) => void memoire.set(k, v),
    };
    const p = progressionNeuve();
    finirPartie(p, 'duel', 42, le(1));
    expect(enregistrer(s, p)).toBe(true);
    expect(charger(s)).toEqual(p);
    memoire.set(CLE_STOCKAGE, '{oups');
    expect(charger(s)).toEqual(progressionNeuve());
    expect(charger(null)).toEqual(progressionNeuve());
    expect(
      enregistrer(
        {
          setItem: () => {
            throw new Error('plein');
          },
        },
        p,
      ),
    ).toBe(false);
  });
});
