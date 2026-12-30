import { describe, expect, it } from 'vitest';
import {
  JOUR,
  apprendre,
  partSue,
  poidsTirage,
  souvenirDe,
  tirer,
  type Maitrise,
} from '../../src/jeux/commun/maitrise';
import type { Position } from '../../src/music/manche';

const p: Position = { corde: 5, case: 3 };
const bien = { juste: true, rapide: true };

describe('mémoire du joueur', () => {
  it('ne monte pas au-delà de la boîte 2 dans la même séance', () => {
    const m: Maitrise = {};
    for (let i = 0; i < 20; i++) apprendre(m, 'placer', p, bien, 1000 + i);
    expect(souvenirDe(m, 'placer', p)).toMatchObject({ boite: 2, essais: 20, justes: 20 });
  });
  it('monte en revenant après le délai, et demande alors une réponse rapide', () => {
    const m: Maitrise = {};
    apprendre(m, 'placer', p, bien, 0);
    apprendre(m, 'placer', p, bien, 1);
    expect(apprendre(m, 'placer', p, { juste: true, rapide: false }, JOUR).boite).toBe(2);
    expect(apprendre(m, 'placer', p, bien, JOUR).boite).toBe(3);
  });
  it('descend d’une boîte après une erreur, et la note est à revoir tout de suite', () => {
    const m: Maitrise = {};
    apprendre(m, 'nommer', p, bien, 0);
    expect(apprendre(m, 'nommer', p, { juste: false, rapide: false }, 5)).toMatchObject({ boite: 0, aRevoirMs: 5 });
    expect(apprendre(m, 'nommer', p, { juste: false, rapide: false }, 6).boite).toBe(0);
  });
  it('garde les compétences séparées et les réunit dans la carte', () => {
    const m: Maitrise = {};
    apprendre(m, 'placer', p, bien, 0);
    expect(souvenirDe(m, 'nommer', p).boite).toBe(0);
    expect(partSue(m, p)).toBeCloseTo(1 / 15);
  });
  it('tire plus souvent ce qui n’est pas su, et évite les notes récentes', () => {
    const m: Maitrise = {};
    apprendre(m, 'placer', p, bien, 0);
    apprendre(m, 'placer', p, bien, 0);
    const autre: Position = { corde: 5, case: 2 };
    expect(poidsTirage(m, 'placer', autre, 1)).toBeGreaterThan(poidsTirage(m, 'placer', p, 1));
    expect(
      tirer(
        [p, autre],
        () => 1,
        () => 0,
        [p],
      ),
    ).toEqual(autre);
    expect(
      tirer(
        [p],
        () => 1,
        () => 0.99,
        [p],
      ),
    ).toEqual(p);
  });
});
