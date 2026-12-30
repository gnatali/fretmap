// Journal des trois jeux : chaque réponse de chaque partie, pour régler les vitesses et les seuils sur des mesures.
// Gardé à part de la progression, comme celui de « Notes qui tombent » (jeu/stockage.ts).
import type { Position } from '../../music/manche';
import { noteDePosition } from '../../music/manche';
import type { NomNote } from '../../music/notes';
import type { Stockage } from '../../progression/stockage';
import type { Jeu } from './progression';

export const CLE_JOURNAL_JEUX = 'fretmap.journal-jeux.v1';
export const FORMAT_JOURNAL_JEUX = 'fretmap-jeux-journal';
/** Parties gardées : une partie fait une dizaine de ko au plus. */
export const PARTIES_JEUX_GARDEES = 100;

export interface ReponseJeu {
  /** Temps du jeu depuis le début de la partie, sans les pauses. */
  tMs: number;
  position: Position;
  nom: NomNote;
  juste: boolean;
  /** Depuis la demande, ou depuis la dernière erreur sur la même note. */
  tempsMs: number;
  /** Duel et constellations : case touchée. Course : nom choisi. null : rien avant la fin du temps. */
  repondu: Position | NomNote | null;
}
export interface PartieJeu {
  jeu: Jeu;
  debut: string;
  /** Combat, secteur de départ ou note de la constellation. */
  reglages: Record<string, string | number | boolean>;
  /** null : partie quittée avant la fin. */
  resume: Record<string, string | number | boolean> | null;
  reponses: ReponseJeu[];
}

/** Carnet d'une partie : se remplit pendant le jeu, se ferme une seule fois. */
export class Carnet {
  private readonly reponses: ReponseJeu[] = [];
  private clos = false;
  private readonly debut = new Date();
  constructor(
    private readonly jeu: Jeu,
    private readonly reglages: PartieJeu['reglages'],
    private readonly ranger: (partie: PartieJeu) => void,
  ) {}

  noter(position: Position, juste: boolean, tMs: number, tempsMs: number, repondu: ReponseJeu['repondu']): void {
    this.reponses.push({
      tMs: Math.round(tMs),
      position: { ...position },
      nom: noteDePosition(position).nom,
      juste,
      tempsMs: Math.round(tempsMs),
      repondu,
    });
  }
  /** Range la partie si elle a au moins une réponse. */
  clore(resume: PartieJeu['resume'] = null): void {
    if (this.clos) return;
    this.clos = true;
    if (this.reponses.length === 0) return;
    this.ranger({
      jeu: this.jeu,
      debut: this.debut.toISOString(),
      reglages: this.reglages,
      resume,
      reponses: this.reponses,
    });
  }
}

export function chargerJournalJeux(stockage: Stockage | null): PartieJeu[] {
  try {
    const lu: unknown = JSON.parse(stockage?.getItem(CLE_JOURNAL_JEUX) ?? '[]');
    return Array.isArray(lu) ? lu.filter((p) => typeof p?.debut === 'string' && Array.isArray(p.reponses)) : [];
  } catch {
    return [];
  }
}
export function ajouterPartieJeux(stockage: Stockage | null, partie: PartieJeu): boolean {
  try {
    if (!stockage) return false;
    const parties = [...chargerJournalJeux(stockage), partie].slice(-PARTIES_JEUX_GARDEES);
    stockage.setItem(CLE_JOURNAL_JEUX, JSON.stringify(parties));
    return true;
  } catch {
    return false;
  }
}
export function exporterJournalJeux(parties: readonly PartieJeu[], date: Date): string {
  return `${JSON.stringify({ format: FORMAT_JOURNAL_JEUX, version: 1, exporte: date.toISOString(), parties }, null, 1)}\n`;
}
/** « journal-jeux-20261230-1930.json », en heure locale. */
export function nomFichierJournalJeux(date: Date): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  const jour = `${date.getFullYear()}${deux(date.getMonth() + 1)}${deux(date.getDate())}`;
  return `journal-jeux-${jour}-${deux(date.getHours())}${deux(date.getMinutes())}.json`;
}
