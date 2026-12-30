// Règles du « Ciel de cordes » (nom → toutes ses positions, cases 0 à 12). Chaque note est une constellation à
// allumer ; elle pâlit avec le temps et se rallume en la refaisant. Temps passé en paramètre, sans DOM.
import { NUMEROS_CORDES, casesDeLaNote, noteDePosition, type Position } from '../../music/manche';
import { NOMS_NOTES, type NomNote } from '../../music/notes';
import { JOUR, memePosition } from '../commun/maitrise';

export const NATURELLES: readonly NomNote[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const ALTEREES: readonly NomNote[] = NOMS_NOTES.filter((n) => n.includes('#'));
/** Mauvaises étoiles permises avant que le ciel se couvre. */
export const SOUFFLES = 3;
/** Temps moyen par étoile pour la 3e étoile de la constellation. */
export const RAPIDE_MS = 3000;
/** Délai avant qu'une constellation pâlisse, selon ses étoiles. Valeurs de départ. */
export const PALIT_APRES_MS: readonly number[] = [0, JOUR, 3 * JOUR, 7 * JOUR];

export function etoilesDe(nom: NomNote): Position[] {
  return NUMEROS_CORDES.flatMap((corde) => casesDeLaNote(nom, corde).map((k): Position => ({ corde, case: k })));
}

/** Tracé de la constellation : de proche en proche, en partant de l'étoile la plus grave du manche. */
export function trace(nom: NomNote): Position[] {
  const reste = etoilesDe(nom);
  reste.sort((a, b) => a.case - b.case || b.corde - a.corde);
  const chemin = [reste.shift()!];
  const distance = (a: Position, b: Position) => Math.hypot(a.case - b.case, (a.corde - b.corde) * 1.2);
  while (reste.length > 0) {
    const ici = chemin[chemin.length - 1]!;
    reste.sort((a, b) => distance(ici, a) - distance(ici, b));
    chemin.push(reste.shift()!);
  }
  return chemin;
}

export interface FormeOctave {
  vers: Position;
  cordes: number;
  cases: number;
}
/** Forme d'octave qui part d'une position : 2 cordes plus haut et 2 ou 3 cases plus loin, si elle tient sur le manche. */
export function octaveDepuis(p: Position): FormeOctave | null {
  const corde = p.corde - 2;
  if (corde < 1) return null;
  const midi = noteDePosition(p).midi + 12;
  for (const cases of [2, 3]) {
    if (p.case + cases > 12) continue;
    const vers = { corde, case: p.case + cases } as Position;
    if (noteDePosition(vers).midi === midi) return { vers, cordes: 2, cases };
  }
  return null;
}

export type EvenementCiel =
  | { type: 'allumee'; position: Position; tempsMs: number; reste: number }
  | { type: 'erreur'; position: Position }
  | { type: 'fin'; reussie: boolean; etoiles: number };

export class Constellation {
  readonly cibles: readonly Position[];
  readonly allumees: Position[] = [];
  erreurs = 0;
  terminee = false;
  private depuisMs: number;

  constructor(
    readonly nom: NomNote,
    private readonly debutMs: number,
  ) {
    this.cibles = etoilesDe(nom);
    this.depuisMs = debutMs;
  }

  get reste(): Position[] {
    return this.cibles.filter((c) => !this.allumees.some((a) => memePosition(a, c)));
  }

  toucher(position: Position, tMs: number): EvenementCiel[] {
    if (this.terminee || this.allumees.some((a) => memePosition(a, position))) return [];
    if (!this.cibles.some((c) => memePosition(c, position))) {
      this.erreurs++;
      const erreur: EvenementCiel = { type: 'erreur', position };
      if (this.erreurs < SOUFFLES) return [erreur];
      this.terminee = true;
      return [erreur, { type: 'fin', reussie: false, etoiles: 0 }];
    }
    this.allumees.push(position);
    const evenements: EvenementCiel[] = [
      { type: 'allumee', position, tempsMs: tMs - this.depuisMs, reste: this.reste.length },
    ];
    this.depuisMs = tMs;
    if (this.reste.length === 0) {
      this.terminee = true;
      const rapide = (tMs - this.debutMs) / this.cibles.length <= RAPIDE_MS;
      evenements.push({ type: 'fin', reussie: true, etoiles: this.erreurs === 0 ? (rapide ? 3 : 2) : 1 });
    }
    return evenements;
  }
}

/** Éclat d'une constellation, de 1 (vient d'être allumée) à 0,35 (à rallumer). */
export function eclat(c: { etoiles: number; aRevoirMs: number }, maintenantMs: number): number {
  const total = PALIT_APRES_MS[c.etoiles] ?? JOUR;
  const reste = (c.aRevoirMs - maintenantMs) / total;
  return 0.35 + 0.65 * Math.max(0, Math.min(1, reste));
}
