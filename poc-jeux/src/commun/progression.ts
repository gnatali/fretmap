// Progression du joueur dans les trois jeux : points, série de jours, défi du jour, étoiles et records. Enregistrée
// dans localStorage quand il est disponible ; les jeux marchent aussi sans. Séparée de celle de l'application.
import type { NomNote } from '../music/notes';
import type { Maitrise } from './maitrise';

export type Jeu = 'duel' | 'route' | 'ciel';
export const JEUX: readonly Jeu[] = ['duel', 'route', 'ciel'];
export const CLE_STOCKAGE = 'fretmap.poc-jeux.v1';
/** Points donnés quand les trois jeux ont été joués dans la journée. */
export const BONUS_DEFI = 150;

export interface Progression {
  version: 1;
  points: number;
  maitrise: Maitrise;
  /** Étoiles (0 à 3) par combat ; la clé finit par « # » avec les dièses. */
  duel: Record<string, number>;
  route: { record: number; secteur: number };
  ciel: Partial<Record<NomNote, { etoiles: number; aRevoirMs: number }>>;
  serie: { jours: number; dernier: string | null };
  defi: { jour: string; faits: Jeu[] };
  son: boolean;
}

export function progressionNeuve(): Progression {
  return {
    version: 1,
    points: 0,
    maitrise: {},
    duel: {},
    route: { record: 0, secteur: 1 },
    ciel: {},
    serie: { jours: 0, dernier: null },
    defi: { jour: '', faits: [] },
    son: true,
  };
}

/** Jour local « AAAA-MM-JJ ». */
export function jourDe(date: Date): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

/** Nombre de jours entre deux jours locaux (indépendant de l'heure d'été). */
export function ecartJours(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export interface BilanJour {
  serie: number;
  defiReussi: boolean;
}

/**
 * Fin d'une partie : points, série de jours et défi du jour. Un jour manqué est pardonné (la série continue), deux la
 * font repartir à 1 : la série encourage à revenir sans punir une absence. Modifie `p`.
 */
export function finirPartie(p: Progression, jeu: Jeu, points: number, date: Date): BilanJour {
  const jour = jourDe(date);
  p.points += Math.max(0, Math.round(points));
  if (p.serie.dernier !== jour) {
    const ecart = p.serie.dernier ? ecartJours(p.serie.dernier, jour) : Infinity;
    p.serie = { jours: ecart >= 1 && ecart <= 2 ? p.serie.jours + 1 : 1, dernier: jour };
  }
  if (p.defi.jour !== jour) p.defi = { jour, faits: [] };
  const avant = p.defi.faits.length;
  if (!p.defi.faits.includes(jeu)) p.defi.faits.push(jeu);
  const defiReussi = avant < JEUX.length && p.defi.faits.length === JEUX.length;
  if (defiReussi) p.points += BONUS_DEFI;
  return { serie: p.serie.jours, defiReussi };
}

/** Série affichée : 0 si elle est perdue (plus d'un jour manqué). */
export function serieEnCours(p: Progression, date: Date): number {
  return p.serie.dernier && ecartJours(p.serie.dernier, jourDe(date)) <= 2 ? p.serie.jours : 0;
}

const RANGS = ['Gratteur du dimanche', 'Apprenti', 'Rythmique', 'Soliste', 'Virtuose', 'Légende du manche'] as const;
/** Rang du joueur : 0, 500, 2000, 4500, 8000 et 12500 points. */
export function rangDe(points: number): { nom: string; suivant: number | null; part: number } {
  const n = Math.min(RANGS.length - 1, Math.floor(Math.sqrt(points / 500)));
  const seuil = (k: number) => 500 * k * k;
  if (n === RANGS.length - 1) return { nom: RANGS[n]!, suivant: null, part: 1 };
  return { nom: RANGS[n]!, suivant: seuil(n + 1), part: (points - seuil(n)) / (seuil(n + 1) - seuil(n)) };
}

export function charger(stockage: Pick<Storage, 'getItem'> | null): Progression {
  const neuve = progressionNeuve();
  try {
    const lu: unknown = JSON.parse(stockage?.getItem(CLE_STOCKAGE) ?? 'null');
    if (typeof lu !== 'object' || lu === null || (lu as Progression).version !== 1) return neuve;
    return { ...neuve, ...(lu as Progression) };
  } catch {
    return neuve;
  }
}

export function enregistrer(stockage: Pick<Storage, 'setItem'> | null, p: Progression): boolean {
  try {
    stockage?.setItem(CLE_STOCKAGE, JSON.stringify(p));
    return stockage !== null;
  } catch {
    return false;
  }
}
