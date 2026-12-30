import { describe, expect, it } from 'vitest';
import { suite } from '../../src/jeux/commun/ui';
import { noteDePosition, positions } from '../../src/music/manche';
import {
  Course,
  DELAI_DEPART_MS,
  DELAI_MIN_MS,
  PORTES_PAR_SECTEUR,
  TURBO_MS,
  delaiDuSecteur,
  leurres,
  notesDuSecteur,
  type EvenementCourse,
} from '../../src/jeux/route/regles';

const nouvelle = (secteur = 1) => {
  const c = new Course(
    secteur,
    0,
    () => 1,
    () => false,
    suite(4),
  );
  c.avancer(0);
  return c;
};

describe('course', () => {
  it('commence aux cordes à vide et ajoute trois notes par secteur, naturelles d’abord', () => {
    expect(notesDuSecteur(1).every((p) => p.case === 0)).toBe(true);
    expect(notesDuSecteur(2)).toHaveLength(9);
    expect(notesDuSecteur(15).every((p) => !noteDePosition(p).nom.includes('#'))).toBe(true);
    expect(notesDuSecteur(99)).toHaveLength(78);
  });
  it('propose trois noms différents, sans dièse tant qu’il n’y en a pas dans la course', () => {
    const hasard = suite(8);
    for (const p of positions())
      for (const dieses of [true, false]) {
        const noms = [noteDePosition(p).nom, ...leurres(p, dieses, hasard)];
        expect(new Set(noms).size).toBe(3);
        if (!dieses) expect(noms.slice(1).some((n) => n.includes('#'))).toBe(false);
      }
  });
  it('accélère de secteur en secteur, jusqu’à un minimum', () => {
    expect(delaiDuSecteur(1)).toBe(DELAI_DEPART_MS);
    expect(delaiDuSecteur(3)).toBeLessThan(delaiDuSecteur(2));
    expect(delaiDuSecteur(80)).toBe(DELAI_MIN_MS);
  });
  it('lance le turbo au choix, qui est définitif', () => {
    const c = nouvelle();
    const bonne = c.porte!.bonne;
    expect(c.choisir(bonne, 1000)).toBe(true);
    expect(c.choisir((bonne + 1) % 3, 1010)).toBe(false);
    expect(c.avancer(1000 + TURBO_MS - 1)).toEqual([]);
    expect(c.avancer(1000 + TURBO_MS)).toMatchObject([{ type: 'juste', rapide: true, points: 150, tempsMs: 1000 }]);
  });
  it('retire un bouclier pour une fausse voie ou sans réponse, et finit au troisième', () => {
    const c = nouvelle();
    c.choisir((c.porte!.bonne + 1) % 3, 0);
    expect(c.avancer(TURBO_MS)).toMatchObject([{ type: 'choc' }]);
    const vus: EvenementCourse[] = [];
    for (let t = 1000; !c.terminee; t += 500) vus.push(...c.avancer(t));
    expect(vus.filter((e) => e.type === 'choc')).toMatchObject([{ choix: null }, { choix: null }]);
    expect(vus.at(-1)).toEqual({ type: 'fin' });
  });
  it('passe au secteur suivant avec ses nouvelles notes et rend un bouclier', () => {
    const c = nouvelle();
    c.boucliers = 1;
    let t = 0;
    let passage: EvenementCourse | undefined;
    for (let i = 0; i < PORTES_PAR_SECTEUR; i++) {
      while (!c.porte) c.avancer((t += 100));
      c.choisir(c.porte.bonne, t);
      passage = c.avancer((t += TURBO_MS)).find((e) => e.type === 'secteur');
    }
    expect(passage).toMatchObject({ secteur: 2 });
    expect(passage?.type === 'secteur' && passage.nouvelles).toHaveLength(3);
    expect(c.boucliers).toBe(2);
    expect(c.multiplicateur).toBe(3);
  });
});
