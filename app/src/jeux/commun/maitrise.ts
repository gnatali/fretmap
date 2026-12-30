// Mémoire du joueur, commune aux trois jeux : pour chaque position et chaque façon de la connaître, une « boîte » de 0
// à 5 (principe de Leitner). Les premières boîtes se gagnent dans la partie ; les suivantes seulement en revenant
// après un délai, pour que la note soit sue d'un jour à l'autre et pas seulement répétée. Fonctions pures, sans DOM.
import type { Position } from '../../music/manche';

/** placer : nom → case (duel) ; nommer : case → nom (course) ; reperer : nom → toutes ses positions (constellations). */
export type Competence = 'placer' | 'nommer' | 'reperer';
export const COMPETENCES: readonly Competence[] = ['placer', 'nommer', 'reperer'];

export const BOITE_MAX = 5;
const MINUTE = 60_000;
export const JOUR = 24 * 60 * MINUTE;
/** Délai avant qu'une note de chaque boîte soit à revoir. Valeurs de départ, à régler sur les journaux. */
export const DELAIS_MS: readonly number[] = [0, 0, 12 * 60 * MINUTE, 3 * JOUR, 7 * JOUR, 21 * JOUR];

export interface Souvenir {
  boite: number;
  /** Instant à partir duquel la note est à revoir (ms, horloge murale). */
  aRevoirMs: number;
  essais: number;
  justes: number;
}
export type Maitrise = Record<string, Souvenir>;

export const cleDe = (competence: Competence, p: Position) => `${competence}:${p.corde}-${p.case}`;
export const memePosition = (a: Position, b: Position) => a.corde === b.corde && a.case === b.case;

const NEUF: Souvenir = { boite: 0, aRevoirMs: 0, essais: 0, justes: 0 };
export function souvenirDe(m: Maitrise, competence: Competence, p: Position): Souvenir {
  return m[cleDe(competence, p)] ?? NEUF;
}

/**
 * Enregistre une réponse. Juste : une boîte de plus si la note était à revoir et si la réponse était rapide (la
 * rapidité ne compte pas avant la boîte 2). Fausse : une boîte de moins. Modifie `m`.
 */
export function apprendre(
  m: Maitrise,
  competence: Competence,
  p: Position,
  reponse: { juste: boolean; rapide: boolean },
  maintenantMs: number,
): Souvenir {
  const avant = souvenirDe(m, competence, p);
  let { boite, aRevoirMs } = avant;
  if (!reponse.juste) {
    boite = Math.max(0, boite - 1);
    aRevoirMs = maintenantMs;
  } else if (maintenantMs >= aRevoirMs && (reponse.rapide || boite < 2)) {
    boite = Math.min(BOITE_MAX, boite + 1);
    aRevoirMs = maintenantMs + DELAIS_MS[boite]!;
  }
  const apres = { boite, aRevoirMs, essais: avant.essais + 1, justes: avant.justes + (reponse.juste ? 1 : 0) };
  m[cleDe(competence, p)] = apres;
  return apres;
}

/** Poids de tirage : de 1 (bien sue, pas à revoir) à 7 (jamais réussie). */
export function poidsTirage(m: Maitrise, competence: Competence, p: Position, maintenantMs: number): number {
  const s = souvenirDe(m, competence, p);
  return 1 + 4 * (1 - s.boite / BOITE_MAX) + (maintenantMs >= s.aRevoirMs ? 2 : 0);
}

/** Part sue d'une position, de 0 à 1 : moyenne des trois façons de la connaître. */
export function partSue(m: Maitrise, p: Position): number {
  return COMPETENCES.reduce((s, c) => s + souvenirDe(m, c, p).boite, 0) / (COMPETENCES.length * BOITE_MAX);
}

/** Tire une position selon son poids, sans les positions à éviter si une autre est possible. */
export function tirer(
  candidates: readonly Position[],
  poids: (p: Position) => number,
  hasard: () => number,
  eviter: readonly Position[] = [],
): Position {
  if (candidates.length === 0) throw new Error('Aucune position à tirer');
  const libres = candidates.filter((c) => !eviter.some((e) => memePosition(c, e)));
  const liste = libres.length > 0 ? libres : candidates;
  let reste = hasard() * liste.reduce((s, p) => s + poids(p), 0);
  for (const p of liste) {
    reste -= poids(p);
    if (reste < 0) return p;
  }
  return liste[liste.length - 1]!;
}
