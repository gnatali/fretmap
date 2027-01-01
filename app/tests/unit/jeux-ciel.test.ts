import { describe, expect, it } from 'vitest';
import { JOUR } from '../../src/jeux/commun/maitrise';
import {
  Constellation,
  duGraveALAigu,
  eclat,
  etoilesDe,
  liens,
  octaveDepuis,
  type EvenementCiel,
} from '../../src/jeux/ciel/regles';
import { noteDePosition, positions, type Position } from '../../src/music/manche';
import { NOMS_NOTES } from '../../src/music/notes';

const cle = (p: Position) => `${p.corde}-${p.case}`;
const jouer = (pasMs: number, erreurs = 0) => {
  const c = new Constellation('C', 0);
  let fin: EvenementCiel | undefined;
  for (let i = 0; i < erreurs; i++) fin = c.toucher({ corde: 6, case: 0 }, 0).at(-1);
  c.cibles.forEach((p, i) => (fin = c.toucher(p, (i + 1) * pasMs).at(-1) ?? fin));
  return fin;
};

describe('constellations', () => {
  it('couvrent tout le manche, chaque position une seule fois', () => {
    const toutes = NOMS_NOTES.flatMap(etoilesDe);
    expect(toutes).toHaveLength(positions().length);
    for (const n of NOMS_NOTES) expect(new Set(etoilesDe(n).map((p) => p.corde)).size).toBe(6);
  });
  it.each(NOMS_NOTES)('relient toutes les étoiles de %s par octaves et mêmes hauteurs', (n) => {
    const tous = liens(n);
    for (const { de, vers, sorte } of tous) {
      expect(noteDePosition(vers).midi - noteDePosition(de).midi).toBe(sorte === 'octave' ? 12 : 0);
      expect(de.corde - vers.corde).toBe(sorte === 'octave' ? 2 : 1);
    }
    const atteintes = new Set([cle(etoilesDe(n)[0]!)]);
    for (let avant = 0; avant < atteintes.size;) {
      avant = atteintes.size;
      for (const { de, vers } of tous)
        if (atteintes.has(cle(de)) || atteintes.has(cle(vers))) atteintes.add(cle(de)).add(cle(vers));
    }
    expect([...atteintes].sort()).toEqual(etoilesDe(n).map(cle).sort());
  });
  it('sonnent du grave à l’aigu, la corde grave d’abord à hauteur égale', () => {
    expect(duGraveALAigu('E').map(cle)).toEqual(['6-0', '6-12', '5-7', '4-2', '3-9', '2-5', '1-0', '1-12']);
  });
  it('donnent des étoiles selon les erreurs et la vitesse', () => {
    expect(jouer(2000)).toMatchObject({ reussie: true, etoiles: 3 });
    expect(jouer(5000)).toMatchObject({ reussie: true, etoiles: 2 });
    expect(jouer(2000, 1)).toMatchObject({ reussie: true, etoiles: 1 });
    expect(jouer(2000, 3)).toMatchObject({ reussie: false });
  });
  it('ignorent une étoile déjà allumée', () => {
    const c = new Constellation('C', 0);
    c.toucher(c.cibles[0]!, 1);
    expect(c.toucher(c.cibles[0]!, 2)).toEqual([]);
  });
  it('connaissent la forme d’octave : deux cordes et 2 ou 3 cases', () => {
    expect(octaveDepuis({ corde: 6, case: 3 })).toEqual({ vers: { corde: 4, case: 5 }, cordes: 2, cases: 2 });
    expect(octaveDepuis({ corde: 4, case: 2 })).toEqual({ vers: { corde: 2, case: 5 }, cordes: 2, cases: 3 });
    expect(octaveDepuis({ corde: 2, case: 1 })).toBeNull();
    expect(octaveDepuis({ corde: 6, case: 12 })).toBeNull();
    for (const p of positions()) {
      const o = octaveDepuis(p);
      if (o) expect(noteDePosition(o.vers).midi - noteDePosition(p).midi).toBe(12);
    }
  });
  it('pâlissent avec le temps', () => {
    const c = { etoiles: 2, aRevoirMs: 3 * JOUR };
    expect(eclat(c, 0)).toBe(1);
    expect(eclat(c, 1.5 * JOUR)).toBeCloseTo(0.675);
    expect(eclat(c, 9 * JOUR)).toBe(0.35);
  });
});
