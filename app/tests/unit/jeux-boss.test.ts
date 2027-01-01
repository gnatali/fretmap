import { describe, expect, it } from 'vitest';
import { memePosition } from '../../src/jeux/commun/maitrise';
import { suite } from '../../src/jeux/commun/ui';
import { DEGATS_PHRASE, DuelBoss } from '../../src/jeux/duel/boss';
import { MELODIES, jouerAir, lirePartition } from '../../src/jeux/duel/melodies';
import { COMBATS, MONDES, positionsDuMonde, type EvenementDuel } from '../../src/jeux/duel/regles';
import { noteDePosition, type Position } from '../../src/music/manche';

const BOSS = COMBATS.filter((c) => c.boss);
const cle = (p: Position) => `${p.corde}-${p.case}`;
const creer = (combat = BOSS[0]!, dieses = false, poids: (p: Position) => number = () => 1) =>
  new DuelBoss(combat, dieses, 0, poids, suite(1));
/** Avance jusqu'à la prochaine note demandée, et rend l'heure et les événements passés. */
function attendre(d: DuelBoss, t: number): { t: number; vus: EvenementDuel[] } {
  const vus: EvenementDuel[] = [];
  while (!d.attendue && !d.terminee) vus.push(...d.avancer((t += 100)));
  return { t, vus };
}
/** Joue juste jusqu'à la fin, en répondant en `reponseMs`. */
function gagner(d: DuelBoss, t = 0, reponseMs = 500): EvenementDuel[] {
  const vus: EvenementDuel[] = [];
  while (!d.terminee) {
    const a = attendre(d, t);
    t = a.t + reponseMs;
    vus.push(...a.vus, ...d.toucher(d.attendue!, t));
  }
  return vus;
}
const faute = (d: DuelBoss): Position => ({ ...d.attendue!, case: d.attendue!.case === 0 ? 1 : 0 });

describe('mélodies des boss', () => {
  it('lit une partition', () => {
    expect(lirePartition('E4 F#4:1.5', 0.5)).toEqual([
      { midi: 64, temps: 0.5 },
      { midi: 66, temps: 1.5 },
    ]);
    expect(() => lirePartition('H4')).toThrow();
  });
  it('donne une mélodie à chaque boss, jouable dans ses zones, et jamais au-delà de son monde', () => {
    for (const combat of BOSS)
      for (const dieses of [false, true]) {
        const d = creer(combat, dieses);
        for (const { monde, touches } of d.etapes) {
          const { caseMin, caseMax } = MONDES[monde]!;
          expect(monde).toBeLessThanOrEqual(combat.monde);
          for (const { position: p } of touches) {
            expect(p.case).toBeGreaterThanOrEqual(caseMin);
            expect(p.case).toBeLessThanOrEqual(caseMax);
          }
        }
        const noms = d.etapes.flatMap((e) => e.touches.map((x) => noteDePosition(x.position).nom));
        expect(noms.some((n) => n.includes('#'))).toBe(dieses);
        // Tous les mondes appris sont repris.
        expect(new Set(d.etapes.map((e) => e.monde)).size).toBe(combat.monde + 1);
      }
  });
  it('les touches, répétitions comprises, redonnent l’air à l’octave près', () => {
    const [premiere] = creer().etapes;
    const jouees = premiere!.touches.flatMap((x) => Array<number>(x.repetitions).fill(noteDePosition(x.position).midi));
    const ecarts = (m: number[]) => m.slice(1).map((v, i) => v - m[i]!);
    const air = jouerAir(MELODIES['1-4']!).notes.map((n) => n.midi);
    expect(ecarts(jouees)).toEqual(ecarts(air.slice(0, jouees.length)));
  });
  it('les couplets demandent des notes absentes de la mélodie, les moins bien sues d’abord', () => {
    const couvertes = BOSS.map((combat) => {
      const d = creer(combat);
      const refrains = new Set(
        d.etapes.filter((e) => e.genre === 'refrain').flatMap((e) => e.touches.map((x) => cle(x.position))),
      );
      const couplets = d.etapes
        .filter((e) => e.genre === 'couplet')
        .flatMap((e) => e.touches.map((x) => cle(x.position)));
      expect(new Set(couplets).size).toBe(couplets.length);
      expect(couplets.some((c) => refrains.has(c))).toBe(false);
      return [refrains.size, refrains.size + couplets.length];
    });
    expect(couvertes).toEqual([
      [13, 18],
      [22, 30],
      [21, 31],
    ]);
    const libre = positionsDuMonde(2, false).find((p) => p.corde === 1)!;
    const d = creer(BOSS[2], false, (p) => (memePosition(p, libre) ? 7 : 1));
    const aigus = d.etapes.find((e) => e.genre === 'couplet' && e.monde === 2)!;
    expect(aigus.touches[0]!.position).toEqual(libre);
  });
  it('joue l’air en rythme, ou seulement son début', () => {
    const melodie = MELODIES['1-4']!;
    const debut = jouerAir(melodie, 8);
    expect(debut.notes).toHaveLength(8);
    expect(debut.dureeMs).toBeCloseTo(3200);
    expect(jouerAir(melodie).notes).toHaveLength(30);
  });
});

describe('combat de boss', () => {
  it('entre en musique, annonce chaque étape, et se gagne sans faute avec trois étoiles', () => {
    for (const combat of BOSS)
      for (const dieses of [false, true]) {
        const d = creer(combat, dieses);
        const vus = gagner(d);
        expect(vus[0]).toEqual({ type: 'entree' });
        expect(vus.filter((e) => e.type === 'etape')).toHaveLength(d.etapes.length);
        expect(vus.filter((e) => e.type === 'touche' && e.phrase === 'parfaite')).toHaveLength(d.nombreRefrains);
        expect(vus.at(-1)).toEqual({ type: 'fin', victoire: true, etoiles: 3 });
        expect(d.pv).toBe(0);
      }
  });
  it('l’air d’entrée se passe', () => {
    const d = creer();
    d.avancer(0);
    expect(d.avancer(10)).toEqual([]);
    d.passer(20);
    expect(d.avancer(20)).toEqual([{ type: 'etape' }]);
  });
  it('la vitesse ne raccourcit pas le combat', () => {
    const vite = creer();
    const lent = creer();
    gagner(vite, 0, 100);
    gagner(lent, 0, 4000);
    expect(vite.justes).toBe(lent.justes);
  });
  it('chaque note a son propre temps, raccourci par une mauvaise case, avec une aide après deux', () => {
    const d = creer();
    const { t } = attendre(d, 0);
    expect(d.toucher(faute(d), t)).toMatchObject([{ type: 'erreur', aide: false }]);
    expect(d.tempsRestant(t)).toBeCloseTo(0.8);
    expect(d.toucher(faute(d), t)).toMatchObject([{ type: 'erreur', aide: true }]);
    expect(d.toucher(d.attendue!, t + 100)).toMatchObject([{ type: 'touche', propre: false, critique: false }]);
    expect(d.tempsRestant(t + 100)).toBe(1);
  });
  it('temps écoulé : un cœur perdu, et on reprend à la note manquée', () => {
    const d = creer();
    let { t } = attendre(d, 0);
    d.toucher(d.attendue!, t);
    d.toucher(d.attendue!, t);
    const manquee = d.attendue!;
    expect(d.avancer((t += 6000))).toEqual([{ type: 'attaque', solution: manquee }]);
    expect(d.coeurs).toBe(2);
    attendre(d, t);
    expect(d.rang).toBe(2);
    expect(d.attendue).toEqual(manquee);
  });
  it('une phrase sans faute rend un cœur, sans rendre la troisième étoile', () => {
    const d = creer();
    const { t } = attendre(d, 0);
    d.avancer(t + 6000);
    const vus = gagner(d, t + 6000);
    const phrases = vus.filter((e) => e.type === 'touche' && e.phrase);
    expect(phrases[0]).toMatchObject({ phrase: 'finie', soin: false, degats: 1 + DEGATS_PHRASE });
    expect(phrases[1]).toMatchObject({ phrase: 'parfaite', soin: true });
    expect(d.coeurs).toBe(3);
    expect(vus.at(-1)).toMatchObject({ victoire: true, etoiles: 2 });
  });
  it('le joueur perd après trois attaques', () => {
    const d = creer();
    let t = 0;
    const vus: EvenementDuel[] = [];
    while (!d.terminee) vus.push(...d.avancer((t += 500)));
    expect(vus.filter((e) => e.type === 'attaque')).toHaveLength(3);
    expect(vus.at(-1)).toEqual({ type: 'fin', victoire: false, etoiles: 0 });
  });
});
