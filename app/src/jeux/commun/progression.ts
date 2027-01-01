// Progression du joueur dans les trois jeux : points, série de jours, défi du jour, étoiles et records. Enregistrée
// avec la progression de l'application (progression/modele.ts, champ `jeux`), donc dans son export et son import.
import { t } from '../../langue';
import { NOMS_NOTES, type NomNote } from '../../music/notes';
import { BOITE_MAX, type Maitrise } from './maitrise';

export type Jeu = 'duel' | 'route' | 'ciel';
export const JEUX: readonly Jeu[] = ['duel', 'route', 'ciel'];
/** Points donnés quand les trois jeux ont été joués dans la journée. */
export const BONUS_DEFI = 150;

export interface ProgressionJeux {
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

export function progressionNeuve(): ProgressionJeux {
  return {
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
export function finirPartie(p: ProgressionJeux, jeu: Jeu, points: number, date: Date): BilanJour {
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
export function serieEnCours(p: ProgressionJeux, date: Date): number {
  return p.serie.dernier && ecartJours(p.serie.dernier, jourDe(date)) <= 2 ? p.serie.jours : 0;
}

const RANGS = [
  ['Gratteur du dimanche', 'Sunday strummer'],
  ['Apprenti', 'Apprentice'],
  ['Rythmique', 'Rhythm player'],
  ['Soliste', 'Soloist'],
  ['Virtuose', 'Virtuoso'],
  ['Légende du manche', 'Fretboard legend'],
] as const;
/** Rang du joueur : 0, 500, 2000, 4500, 8000 et 12500 points. */
export function rangDe(points: number): { nom: string; suivant: number | null; part: number } {
  const n = Math.min(RANGS.length - 1, Math.floor(Math.sqrt(points / 500)));
  const seuil = (k: number) => 500 * k * k;
  const [francais, anglais] = RANGS[n]!;
  const nom = t(francais, anglais);
  if (n === RANGS.length - 1) return { nom, suivant: null, part: 1 };
  return { nom, suivant: seuil(n + 1), part: (points - seuil(n)) / (seuil(n + 1) - seuil(n)) };
}

type Brut = Record<string, unknown>;
const objet = (v: unknown): Brut => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Brut) : {});
const entier = (v: unknown, max = Infinity, defaut = 0) =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max ? (v as number) : defaut;
const temps = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const estJour = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Progression des jeux lue dans le stockage ou un import : chaque champ absent ou invalide reprend sa valeur neuve. */
export function lireProgressionJeux(valeur: unknown): ProgressionJeux {
  const p = objet(valeur);
  const neuve = progressionNeuve();
  for (const [cle, v] of Object.entries(objet(p.maitrise))) {
    const s = objet(v);
    if (!/^(placer|nommer|reperer):[1-6]-(\d|1[0-2])$/.test(cle)) continue;
    const essais = entier(s.essais);
    neuve.maitrise[cle] = {
      boite: entier(s.boite, BOITE_MAX),
      aRevoirMs: temps(s.aRevoirMs),
      essais,
      justes: entier(s.justes, essais),
    };
  }
  for (const [cle, v] of Object.entries(objet(p.duel))) if (/^[1-3]-[1-4]#?$/.test(cle)) neuve.duel[cle] = entier(v, 3);
  const route = objet(p.route);
  neuve.route = { record: entier(route.record), secteur: Math.max(1, entier(route.secteur, 100, 1)) };
  const ciel = objet(p.ciel);
  for (const nom of NOMS_NOTES) {
    const c = objet(ciel[nom]);
    const etoiles = entier(c.etoiles, 3);
    if (etoiles > 0) neuve.ciel[nom] = { etoiles, aRevoirMs: temps(c.aRevoirMs) };
  }
  const serie = objet(p.serie);
  if (estJour(serie.dernier)) neuve.serie = { jours: entier(serie.jours), dernier: serie.dernier };
  const defi = objet(p.defi);
  if (estJour(defi.jour) && Array.isArray(defi.faits)) {
    const faits = defi.faits;
    neuve.defi = { jour: defi.jour, faits: JEUX.filter((j) => faits.includes(j)) };
  }
  neuve.points = entier(p.points);
  neuve.son = p.son !== false;
  return neuve;
}
