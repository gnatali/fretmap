import { describe, expect, it } from 'vitest';
import { memePosition } from '../../src/jeux/commun/maitrise';
import { COMBATS, Duel, MONDES, combatOuvert, positionsDuCombat, type EvenementDuel } from '../../src/jeux/duel/regles';
import { noteDePosition, type Position } from '../../src/music/manche';
import { suite } from '../../src/jeux/commun/ui';

const [premier, , , boss] = COMBATS;
const nouveau = (combat = premier!, hasard = suite(1)) => {
  const d = new Duel(combat, false, 0, () => 1, hasard);
  d.avancer(0);
  return d;
};
const fausse = (d: Duel): Position => d.positions.find((p) => !memePosition(p, d.attendue!))!;
const types = (e: EvenementDuel[]) => e.map((x) => x.type);

describe('duel', () => {
  it('donne peu de notes par combat, sans doublon de nom sur une corde', () => {
    for (const c of COMBATS) {
      const notes = positionsDuCombat(c, true);
      const cles = notes.map((p) => `${p.corde}${noteDePosition(p).nom}`);
      expect(new Set(cles).size).toBe(cles.length);
      if (!c.boss) expect(positionsDuCombat(c, false).length).toBeLessThanOrEqual(7);
      expect(notes.every((p) => p.case >= MONDES[c.monde]!.caseMin && p.case <= MONDES[c.monde]!.caseMax)).toBe(true);
    }
  });
  it('fait plus de dégâts quand la réponse est rapide', () => {
    const vite = nouveau();
    vite.toucher(vite.attendue!, 1000);
    expect(vite.pv).toBe(premier!.pv - 2);
    const lent = nouveau();
    lent.toucher(lent.attendue!, 6000);
    expect(lent.pv).toBe(premier!.pv - 1);
  });
  it('raccourcit le temps à chaque erreur, et montre la case après deux', () => {
    const d = nouveau();
    expect(d.toucher(fausse(d), 0)).toMatchObject([{ type: 'erreur', aide: false }]);
    expect(d.tempsRestant(0)).toBeCloseTo(0.8);
    expect(d.toucher(fausse(d), 0)).toMatchObject([{ type: 'erreur', aide: true }]);
    expect(d.toucher(d.attendue!, 100)).toMatchObject([{ type: 'touche', propre: false, critique: false }]);
  });
  it('attaque à la fin du temps, et le joueur perd après trois attaques', () => {
    const d = nouveau();
    let t = 0;
    const vus: string[] = [];
    while (!d.terminee) vus.push(...types(d.avancer((t += 500))));
    expect(vus.filter((x) => x === 'attaque')).toHaveLength(3);
    expect(vus.at(-1)).toBe('fin');
    expect(d.toucher({ corde: 6, case: 0 }, t)).toEqual([]);
  });
  it('redemande une note manquée deux questions plus tard', () => {
    const d = nouveau();
    const manquee = d.attendue!;
    d.toucher(fausse(d), 0);
    let t = 100;
    d.toucher(manquee, t);
    const suivantes: Position[] = [];
    for (let i = 0; i < 3; i++) {
      d.avancer((t += 1000));
      suivantes.push(d.attendue!);
      d.toucher(d.attendue!, t + 5000);
      t += 5000;
    }
    expect(suivantes.some((p) => memePosition(p, manquee))).toBe(true);
    expect(memePosition(suivantes[0]!, manquee)).toBe(false);
  });
  it('se gagne sans faute avec trois étoiles, boss et riffs compris', () => {
    for (const combat of [premier!, boss!]) {
      const d = nouveau(combat);
      let t = 0;
      let fin: EvenementDuel | undefined;
      let riffs = 0;
      while (!fin) {
        t += 700;
        d.avancer(t);
        if (!d.attendue) continue;
        const e = d.toucher(d.attendue, t);
        riffs += e.filter((x) => x.type === 'touche' && x.riff).length;
        fin = e.find((x) => x.type === 'fin');
      }
      expect(fin).toMatchObject({ victoire: true, etoiles: 3 });
      expect(riffs > 0).toBe(combat.boss);
    }
  });
  it('ouvre les combats un par un, à part avec les dièses', () => {
    expect(combatOuvert(0, {}, false)).toBe(true);
    expect(combatOuvert(1, {}, false)).toBe(false);
    expect(combatOuvert(1, { '1-1': 1 }, false)).toBe(true);
    expect(combatOuvert(1, { '1-1': 1 }, true)).toBe(false);
  });
});
