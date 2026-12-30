// Règles de la course « Néon Drive » (case → nom). Une position s'allume, trois portes portent un nom de note, on
// choisit la bonne voie. Répondre tôt déclenche le turbo. Temps passé en paramètre, sans DOM.
import { NUMEROS_CORDES, noteDePosition, positions, type Position } from '../../music/manche';
import { NOMS_NOTES, type NomNote } from '../../music/notes';
import { memePosition, tirer } from '../commun/maitrise';

export const BOUCLIERS = 3;
export const PORTES_PAR_SECTEUR = 10;
export const NOTES_PAR_SECTEUR = 3;
/** Temps pour lire une porte au secteur 1, puis part gardée à chaque secteur, sans descendre sous le minimum. */
export const DELAI_DEPART_MS = 7000;
export const PART_PAR_SECTEUR = 0.93;
export const DELAI_MIN_MS = 2400;
/** Temps entre le choix et le passage de la porte (turbo). */
export const TURBO_MS = 480;
export const RAPIDE_MS = 2500;
const PAUSE_JUSTE_MS = 180;
const PAUSE_CHOC_MS = 2100;

const estAlteree = (p: Position) => noteDePosition(p).nom.includes('#');

/** Ordre d'arrivée des notes : cordes à vide, notes naturelles case par case, puis notes altérées. */
export function ordreDesNotes(): Position[] {
  const rang = (p: Position) => p.case + (estAlteree(p) ? 100 : 0);
  return [...positions()].sort(
    (a, b) => rang(a) - rang(b) || NUMEROS_CORDES.indexOf(a.corde) - NUMEROS_CORDES.indexOf(b.corde),
  );
}
export function notesDuSecteur(secteur: number): Position[] {
  return ordreDesNotes().slice(0, 6 + (secteur - 1) * NOTES_PAR_SECTEUR);
}
export function delaiDuSecteur(secteur: number): number {
  return Math.max(DELAI_MIN_MS, DELAI_DEPART_MS * PART_PAR_SECTEUR ** (secteur - 1));
}

/**
 * Deux noms faux, pris parmi les confusions mesurées dans les journaux du mode 1 : la case d'à côté sur la même corde,
 * ou la même case sur la corde voisine. Notes altérées seulement si elles sont déjà dans la course.
 */
export function leurres(p: Position, avecDieses: boolean, hasard: () => number): NomNote[] {
  const midi = noteDePosition(p).midi;
  const nomDe = (m: number) => NOMS_NOTES[((m % 12) + 12) % 12]!;
  const voisins = [1, -1, 2, -2, 5, -5].map((d) => nomDe(midi + d));
  const autres = NOMS_NOTES.filter((n) => !voisins.includes(n));
  const possibles = [...new Set(voisins), ...autres].filter(
    (n) => n !== nomDe(midi) && (avecDieses || !n.includes('#')),
  );
  const proches = possibles.slice(0, 4);
  const premier = proches.splice(Math.floor(hasard() * proches.length), 1)[0]!;
  return [premier, proches[Math.floor(hasard() * proches.length)]!];
}

export interface Porte {
  position: Position;
  noms: NomNote[];
  bonne: number;
  /** Note jamais vue : la bonne voie est montrée. */
  decouverte: boolean;
  debutMs: number;
  passageMs: number;
  dureeMs: number;
  choix: number | null;
}
export type EvenementCourse =
  | { type: 'porte' }
  | { type: 'juste'; position: Position; points: number; rapide: boolean; tempsMs: number; serie: number }
  | { type: 'choc'; position: Position; choix: number | null }
  | { type: 'secteur'; secteur: number; nouvelles: Position[] }
  | { type: 'fin' };

export class Course {
  boucliers = BOUCLIERS;
  score = 0;
  serie = 0;
  meilleureSerie = 0;
  justes = 0;
  passees = 0;
  voie = 1;
  secteur: number;
  secteurMax: number;
  dansSecteur = 0;
  porte: Porte | null = null;
  terminee = false;
  private prochaineMs: number;
  private recentes: Position[] = [];
  private choisiMs = 0;
  private aRevoir: { position: Position; dans: number }[] = [];

  constructor(
    secteur: number,
    debutMs: number,
    private readonly poids: (p: Position) => number = () => 1,
    private readonly inconnue: (p: Position) => boolean = () => false,
    private readonly hasard: () => number = Math.random,
  ) {
    this.secteur = secteur;
    this.secteurMax = secteur;
    this.prochaineMs = debutMs;
  }

  get notes(): Position[] {
    return notesDuSecteur(this.secteur);
  }
  get multiplicateur(): number {
    return Math.min(4, 1 + Math.floor(this.serie / 5));
  }

  /** Choix d'une voie : définitif, il lance le turbo jusqu'à la porte. */
  choisir(voie: number, tMs: number): boolean {
    const porte = this.porte;
    if (!porte || porte.choix !== null || this.terminee || tMs >= porte.passageMs) return false;
    porte.choix = voie;
    this.voie = voie;
    this.choisiMs = tMs;
    porte.passageMs = Math.min(porte.passageMs, tMs + TURBO_MS);
    return true;
  }

  avancer(tMs: number): EvenementCourse[] {
    if (this.terminee) return [];
    if (!this.porte) {
      if (tMs < this.prochaineMs) return [];
      this.preparer(tMs);
      return [{ type: 'porte' }];
    }
    if (tMs < this.porte.passageMs) return [];
    const { position, choix, bonne, debutMs, decouverte } = this.porte;
    this.porte = null;
    this.passees++;
    if (choix !== bonne) {
      this.boucliers--;
      this.serie = 0;
      this.aRevoir.push({ position, dans: 2 });
      this.prochaineMs = tMs + PAUSE_CHOC_MS;
      const choc: EvenementCourse = { type: 'choc', position, choix };
      if (this.boucliers > 0) return [choc];
      this.terminee = true;
      return [choc, { type: 'fin' }];
    }
    const tempsMs = this.choisiMs - debutMs;
    const rapide = tempsMs <= RAPIDE_MS;
    this.justes++;
    this.serie++;
    this.meilleureSerie = Math.max(this.meilleureSerie, this.serie);
    const points = Math.round((decouverte ? 50 : 100 + (rapide ? 50 : 0)) * this.multiplicateur);
    this.score += points;
    this.prochaineMs = tMs + PAUSE_JUSTE_MS;
    const evenements: EvenementCourse[] = [{ type: 'juste', position, points, rapide, tempsMs, serie: this.serie }];
    if (++this.dansSecteur >= PORTES_PAR_SECTEUR) {
      const avant = this.notes;
      this.dansSecteur = 0;
      this.secteur++;
      this.secteurMax = Math.max(this.secteurMax, this.secteur);
      this.boucliers = Math.min(BOUCLIERS, this.boucliers + 1);
      this.prochaineMs = tMs + 1800;
      const nouvelles = this.notes.filter((p) => !avant.some((q) => memePosition(p, q)));
      evenements.push({ type: 'secteur', secteur: this.secteur, nouvelles });
    }
    return evenements;
  }

  private preparer(tMs: number): void {
    for (const r of this.aRevoir) r.dans--;
    const retour = this.aRevoir.findIndex((r) => r.dans <= 0);
    const position =
      retour >= 0
        ? this.aRevoir.splice(retour, 1)[0]!.position
        : tirer(this.notes, this.poids, this.hasard, this.recentes);
    this.recentes = [...this.recentes, position].slice(-3);
    const noms: NomNote[] = leurres(position, this.notes.some(estAlteree), this.hasard);
    const bonne = Math.floor(this.hasard() * 3);
    noms.splice(bonne, 0, noteDePosition(position).nom);
    const dureeMs = delaiDuSecteur(this.secteur);
    this.porte = {
      position,
      noms,
      bonne,
      decouverte: this.inconnue(position),
      debutMs: tMs,
      passageMs: tMs + dureeMs,
      dureeMs,
      choix: null,
    };
  }
}
