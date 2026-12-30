// Règles du duel « Les Gardiens du manche » (nom et corde → case). Un monstre demande une note ; la bonne case lance
// un sort, une mauvaise raccourcit le temps, et à la fin du temps le monstre frappe. Temps passé en paramètre, sans DOM.
import { NUMEROS_CORDES, noteDePosition, type NumeroCorde, type Position } from '../../music/manche';
import { memePosition, tirer } from '../commun/maitrise';

export interface Monde {
  nom: string;
  caseMin: number;
  caseMax: number;
}
/** Trois mondes : le manche par zones de main, sans case en double (0 et 12 ne sont jamais ensemble). */
export const MONDES: readonly Monde[] = [
  { nom: 'La forêt du sillet', caseMin: 0, caseMax: 4 },
  { nom: 'Les forges du milieu', caseMin: 5, caseMax: 8 },
  { nom: 'Les pics des aigus', caseMin: 9, caseMax: 12 },
];

export type Monstre =
  'croche' | 'mediatroll' | 'sourdine' | 'metronome' | 'braise' | 'larsen' | 'ampli' | 'caisse' | 'maestro';

export interface Combat {
  id: string;
  monde: number;
  nom: string;
  monstre: Monstre;
  /** Couleur de rechange du monstre (degrés de teinte). */
  teinte: number;
  cordes: readonly NumeroCorde[];
  boss: boolean;
  pv: number;
  delaiMs: number;
}
const c = (
  id: string,
  monde: number,
  nom: string,
  monstre: Monstre,
  cordes: readonly NumeroCorde[],
  pv: number,
  delaiMs: number,
  teinte = 0,
): Combat => ({ id, monde, nom, monstre, teinte, cordes, boss: cordes.length === 6, pv, delaiMs });

/** Deux cordes par combat (environ 6 notes naturelles), puis un boss sur les six cordes. */
export const COMBATS: readonly Combat[] = [
  c('1-1', 0, 'Croche-patte', 'croche', [6, 5], 14, 10_000),
  c('1-2', 0, 'Médiatroll', 'mediatroll', [4, 3], 16, 10_000),
  c('1-3', 0, 'Chauve-sourdine', 'sourdine', [2, 1], 16, 9_500),
  c('1-4', 0, 'Ampli-gueule', 'ampli', NUMEROS_CORDES, 30, 9_000),
  c('2-1', 1, 'Métronome maudit', 'metronome', [6, 5], 18, 9_000),
  c('2-2', 1, 'Braisillon', 'braise', [4, 3], 18, 9_000),
  c('2-3', 1, 'Croche-braise', 'croche', [2, 1], 18, 8_500, 150),
  c('2-4', 1, 'Grosse Caisse', 'caisse', NUMEROS_CORDES, 34, 8_500),
  c('3-1', 2, 'Larsen', 'larsen', [6, 5], 20, 8_500),
  c('3-2', 2, 'Métronome givré', 'metronome', [4, 3], 20, 8_000, 190),
  c('3-3', 2, 'Sourdine des neiges', 'sourdine', [2, 1], 20, 8_000, 270),
  c('3-4', 2, 'Le Maestro', 'maestro', NUMEROS_CORDES, 38, 8_000),
];

export const COEURS = 3;
/** Réponse rapide : le sort est critique. */
export const RAPIDE_MS = 2500;
/** Série à partir de laquelle la guitare est « en solo » : un dégât de plus. */
export const SERIE_SOLO = 5;
/** Notes d'un riff de boss, dégâts de la dernière si le riff est sans faute. */
export const NOTES_RIFF = 3;
export const DEGATS_RIFF = 3;
/** Part du temps perdue à chaque mauvaise case. */
export const PERTE_ERREUR = 0.2;
/** Mauvaises cases avant que la bonne s'allume. */
export const ERREURS_AVANT_AIDE = 2;
const PAUSE_JUSTE_MS = 650;
const PAUSE_ATTAQUE_MS = 2200;

export function positionsDuCombat(combat: Combat, dieses: boolean): Position[] {
  const { caseMin, caseMax } = MONDES[combat.monde]!;
  return combat.cordes.flatMap((corde) =>
    Array.from({ length: caseMax - caseMin + 1 }, (_, i): Position => ({ corde, case: caseMin + i })).filter(
      (p) => dieses || !noteDePosition(p).nom.includes('#'),
    ),
  );
}

/** Combat ouvert : le premier de chaque monde après le boss du précédent, les autres après celui d'avant. */
export function combatOuvert(index: number, etoiles: Record<string, number>, dieses: boolean): boolean {
  return index === 0 || (etoiles[COMBATS[index - 1]!.id + (dieses ? '#' : '')] ?? 0) > 0;
}

export type EvenementDuel =
  | { type: 'question' }
  | {
      type: 'touche';
      position: Position;
      degats: number;
      critique: boolean;
      riff: boolean;
      propre: boolean;
      tempsMs: number;
    }
  | { type: 'erreur'; position: Position; aide: boolean }
  | { type: 'attaque'; solution: Position }
  | { type: 'fin'; victoire: boolean; etoiles: number };

export class Duel {
  readonly positions: readonly Position[];
  pv: number;
  coeurs = COEURS;
  serie = 0;
  meilleureSerie = 0;
  erreurs = 0;
  justes = 0;
  /** Notes demandées (une, ou trois pour un riff de boss) et rang de celle à jouer. */
  question: Position[] | null = null;
  rang = 0;
  terminee = false;
  aide = false;
  private debutMs = 0;
  private echeanceMs = 0;
  private dureeMs = 1;
  private prochaineMs: number;
  private depuisMs = 0;
  private erreursNote = 0;
  private erreursQuestion = 0;
  /** Notes manquées : redemandées en priorité deux questions plus tard. */
  private revenantes: { position: Position; dans: number }[] = [];
  private recentes: Position[] = [];

  constructor(
    readonly combat: Combat,
    dieses: boolean,
    debutMs: number,
    private readonly poids: (p: Position) => number = () => 1,
    private readonly hasard: () => number = Math.random,
  ) {
    this.positions = positionsDuCombat(combat, dieses);
    this.pv = combat.pv;
    this.prochaineMs = debutMs;
  }

  get attendue(): Position | null {
    return this.question?.[this.rang] ?? null;
  }
  get enSolo(): boolean {
    return this.serie >= SERIE_SOLO;
  }
  /** Temps restant avant l'attaque, de 1 à 0. */
  tempsRestant(tMs: number): number {
    if (!this.question) return 1;
    return Math.max(0, Math.min(1, (this.echeanceMs - tMs) / this.dureeMs));
  }

  avancer(tMs: number): EvenementDuel[] {
    if (this.terminee) return [];
    if (!this.question) {
      if (tMs < this.prochaineMs) return [];
      this.demander(tMs);
      return [{ type: 'question' }];
    }
    if (tMs < this.echeanceMs) return [];
    const solution = this.attendue!;
    this.manquee(solution);
    this.coeurs--;
    this.serie = 0;
    this.question = null;
    this.prochaineMs = tMs + PAUSE_ATTAQUE_MS;
    const evenements: EvenementDuel[] = [{ type: 'attaque', solution }];
    if (this.coeurs === 0) evenements.push(this.finir(false));
    return evenements;
  }

  toucher(position: Position, tMs: number): EvenementDuel[] {
    const attendue = this.attendue;
    if (!attendue || this.terminee) return [];
    if (!memePosition(position, attendue)) {
      this.erreurs++;
      this.erreursNote++;
      this.erreursQuestion++;
      this.serie = 0;
      this.echeanceMs -= this.dureeMs * PERTE_ERREUR;
      this.aide = this.erreursNote >= ERREURS_AVANT_AIDE;
      return [{ type: 'erreur', position, aide: this.aide }];
    }
    const tempsMs = tMs - this.depuisMs;
    const propre = this.erreursNote === 0;
    const critique = propre && tempsMs <= RAPIDE_MS;
    this.justes++;
    this.serie = propre ? this.serie + 1 : 0;
    this.meilleureSerie = Math.max(this.meilleureSerie, this.serie);
    if (!propre) this.manquee(attendue);
    const riff = this.question!.length > 1 && this.rang === this.question!.length - 1 && this.erreursQuestion === 0;
    const degats = 1 + (critique ? 1 : 0) + (this.enSolo ? 1 : 0) + (riff ? DEGATS_RIFF : 0);
    this.pv = Math.max(0, this.pv - degats);
    const evenements: EvenementDuel[] = [{ type: 'touche', position, degats, critique, riff, propre, tempsMs }];
    this.rang++;
    this.erreursNote = 0;
    this.aide = false;
    this.depuisMs = tMs;
    if (this.pv === 0) {
      evenements.push(this.finir(true));
    } else if (this.rang >= this.question!.length) {
      this.question = null;
      this.prochaineMs = tMs + PAUSE_JUSTE_MS;
    }
    return evenements;
  }

  private manquee(position: Position): void {
    if (!this.revenantes.some((r) => memePosition(r.position, position))) this.revenantes.push({ position, dans: 2 });
  }

  private demander(tMs: number): void {
    const nombre = this.combat.boss ? NOTES_RIFF : 1;
    this.question = [];
    for (let i = 0; i < nombre; i++) {
      for (const r of this.revenantes) r.dans--;
      const retour = this.revenantes.findIndex(
        (r) => r.dans <= 0 && !this.recentes.some((p) => memePosition(p, r.position)),
      );
      const position =
        retour >= 0
          ? this.revenantes.splice(retour, 1)[0]!.position
          : tirer(this.positions, this.poids, this.hasard, this.recentes);
      this.question.push(position);
      this.recentes = [...this.recentes, position].slice(-2);
    }
    this.rang = 0;
    this.erreursNote = 0;
    this.erreursQuestion = 0;
    this.aide = false;
    this.debutMs = tMs;
    this.depuisMs = tMs;
    // Un riff laisse 60 % du temps d'une note pour chacune de ses notes.
    this.dureeMs = this.combat.delaiMs * (nombre > 1 ? nombre * 0.6 : 1);
    this.echeanceMs = this.debutMs + this.dureeMs;
  }

  private finir(victoire: boolean): EvenementDuel {
    this.terminee = true;
    this.question = null;
    const etoiles = !victoire ? 0 : this.coeurs === COEURS && this.erreurs <= 2 ? 3 : this.coeurs >= 2 ? 2 : 1;
    return { type: 'fin', victoire, etoiles };
  }
}
