// Combat de boss, « couplet et refrain ». Refrain : le joueur reprend une phrase de la mélodie, note par note, dans la
// zone d'un monde déjà appris. Couplet : le boss réclame des notes que la mélodie n'utilise pas, les moins bien sues
// d'abord. La vie du boss suit l'avancée de l'air, qui va donc toujours jusqu'au bout. Temps en paramètre, sans DOM.
import { memePosition, tirer } from '../commun/maitrise';
import type { Position } from '../../music/manche';
import { MELODIES, jouerAir, placer, type Melodie, type Touche } from './melodies';
import {
  COEURS,
  ERREURS_AVANT_AIDE,
  MONDES,
  PAUSE_ATTAQUE_MS,
  PAUSE_JUSTE_MS,
  PERTE_ERREUR,
  RAPIDE_MS,
  SERIE_SOLO,
  etoilesDuCombat,
  positionsDuMonde,
  type Affrontement,
  type Combat,
  type EvenementDuel,
} from './regles';

/** Dégâts de plus quand une phrase est finie. */
export const DEGATS_PHRASE = 4;
/** Part du temps d'une note (`delaiMs`) laissée à chaque note d'un boss. */
export const PART_DELAI = 0.6;
/** Début de l'air joué à l'entrée du boss, en temps de la mélodie. */
export const TEMPS_ENTREE = 8;
/** Annonce d'un refrain ou d'un couplet, avant sa première note. */
export const ANNONCE_MS = 1300;

export interface Etape {
  genre: 'refrain' | 'couplet';
  monde: number;
  touches: readonly Touche[];
  /** Rang du refrain parmi les refrains, à partir de 1 (0 pour un couplet). */
  numero: number;
}

const cle = (p: Position) => `${p.corde}-${p.case}`;

/** Étapes du combat : les phrases placées sur le manche et les notes des couplets, tirées selon `poids`. */
export function preparerEtapes(
  melodie: Melodie,
  dieses: boolean,
  poids: (p: Position) => number,
  hasard: () => number,
): Etape[] {
  const plan = dieses ? melodie.dieses : melodie.naturelles;
  const vues = new Set<string>();
  let numero = 0;
  // Toutes les phrases d'abord : un couplet ne prend que des notes absentes de la mélodie entière.
  const phrases = plan.map((e) => {
    if (e.genre === 'couplet') return null;
    const { caseMin, caseMax } = MONDES[e.monde]!;
    return placer(e, caseMin, caseMax, vues);
  });
  return plan.map((e, i): Etape => {
    if (e.genre === 'refrain') return { genre: 'refrain', monde: e.monde, touches: phrases[i]!, numero: ++numero };
    const touches: Touche[] = [];
    while (touches.length < e.nombre) {
      const libres = positionsDuMonde(e.monde, dieses).filter((p) => !vues.has(cle(p)));
      if (libres.length === 0) break;
      const max = Math.max(...libres.map(poids));
      const position = tirer(
        libres.filter((p) => poids(p) === max),
        () => 1,
        hasard,
      );
      vues.add(cle(position));
      touches.push({ position, repetitions: 1 });
    }
    return { genre: 'couplet', monde: e.monde, touches, numero: 0 };
  });
}

export class DuelBoss implements Affrontement {
  readonly melodie: Melodie;
  readonly etapes: readonly Etape[];
  readonly nombreRefrains: number;
  readonly pvMax: number;
  pv: number;
  coeurs = COEURS;
  serie = 0;
  meilleureSerie = 0;
  erreurs = 0;
  justes = 0;
  question: Position[] | null = null;
  rang = 0;
  terminee = false;
  /** Étape en cours ; null pendant l'entrée du boss. */
  etape: Etape | null = null;
  private suivante = 0;
  private coups = 0;
  private echeanceMs = 0;
  private depuisMs = 0;
  private erreursNote = 0;
  private phrasePropre = true;
  private entree: 'attente' | 'air' | 'finie' = 'attente';
  /** Ce qui vient à `prochaineMs` : l'étape suivante, ou la question de l'étape en cours. */
  private aVenir: 'etape' | 'question' = 'etape';
  private readonly dureeMs: number;

  constructor(
    readonly combat: Combat,
    dieses: boolean,
    private prochaineMs: number,
    poids: (p: Position) => number = () => 1,
    hasard: () => number = Math.random,
  ) {
    this.melodie = MELODIES[combat.id]!;
    this.etapes = preparerEtapes(this.melodie, dieses, poids, hasard);
    this.nombreRefrains = this.etapes.filter((e) => e.genre === 'refrain').length;
    this.pvMax = this.etapes.reduce((somme, e) => somme + e.touches.length, 0) + this.nombreRefrains * DEGATS_PHRASE;
    this.pv = this.pvMax;
    this.dureeMs = combat.delaiMs * PART_DELAI;
  }

  get attendue(): Position | null {
    return this.question?.[this.rang] ?? null;
  }
  get enSolo(): boolean {
    return this.serie >= SERIE_SOLO;
  }
  tempsRestant(tMs: number): number {
    if (!this.question) return 1;
    return Math.max(0, Math.min(1, (this.echeanceMs - tMs) / this.dureeMs));
  }
  /** Passe l'air d'entrée. */
  passer(tMs: number): void {
    if (this.entree === 'air') this.prochaineMs = tMs;
  }

  avancer(tMs: number): EvenementDuel[] {
    if (this.terminee) return [];
    if (this.question) return tMs < this.echeanceMs ? [] : this.frapper(tMs);
    if (tMs < this.prochaineMs) return [];
    if (this.entree === 'attente') {
      this.entree = 'air';
      this.prochaineMs = tMs + jouerAir(this.melodie, TEMPS_ENTREE).dureeMs + 400;
      return [{ type: 'entree' }];
    }
    this.entree = 'finie';
    if (this.aVenir === 'etape') {
      this.etape = this.etapes[this.suivante++]!;
      this.rang = 0;
      this.phrasePropre = true;
      this.aVenir = 'question';
      this.prochaineMs = tMs + ANNONCE_MS;
      return [{ type: 'etape' }];
    }
    this.question = this.etape!.touches.map((x) => x.position);
    this.demander(tMs);
    return [{ type: 'question' }];
  }

  toucher(position: Position, tMs: number): EvenementDuel[] {
    const { attendue, etape } = this;
    if (!attendue || !etape || this.terminee) return [];
    if (!memePosition(position, attendue)) {
      this.erreurs++;
      this.erreursNote++;
      this.serie = 0;
      this.phrasePropre = false;
      this.echeanceMs -= this.dureeMs * PERTE_ERREUR;
      return [{ type: 'erreur', position, aide: this.erreursNote >= ERREURS_AVANT_AIDE }];
    }
    const tempsMs = tMs - this.depuisMs;
    const propre = this.erreursNote === 0;
    const { repetitions } = etape.touches[this.rang]!;
    this.justes++;
    this.serie = propre ? this.serie + 1 : 0;
    this.meilleureSerie = Math.max(this.meilleureSerie, this.serie);
    this.rang++;
    const finie = this.rang >= etape.touches.length;
    const phrase = !finie || etape.genre === 'couplet' ? null : this.phrasePropre ? 'parfaite' : 'finie';
    const soin = phrase === 'parfaite' && this.coeurs < COEURS;
    if (soin) this.coeurs++;
    const degats = 1 + (phrase ? DEGATS_PHRASE : 0);
    this.pv -= degats;
    const evenements: EvenementDuel[] = [
      {
        type: 'touche',
        position,
        degats,
        critique: propre && tempsMs <= RAPIDE_MS,
        propre,
        tempsMs,
        repetitions,
        phrase,
        soin,
      },
    ];
    if (!finie) this.demander(tMs);
    else {
      this.question = null;
      this.aVenir = 'etape';
      this.prochaineMs = tMs + PAUSE_JUSTE_MS;
      if (this.suivante >= this.etapes.length) evenements.push(this.finir(true));
    }
    return evenements;
  }

  /** Une note à la fois : chacune a son propre temps. */
  private demander(tMs: number): void {
    this.erreursNote = 0;
    this.depuisMs = tMs;
    this.echeanceMs = tMs + this.dureeMs;
  }

  /** Temps écoulé : un cœur de moins, puis on reprend à la note manquée. */
  private frapper(tMs: number): EvenementDuel[] {
    const solution = this.attendue!;
    this.coeurs--;
    this.coups++;
    this.serie = 0;
    this.phrasePropre = false;
    this.question = null;
    this.prochaineMs = tMs + PAUSE_ATTAQUE_MS;
    const evenements: EvenementDuel[] = [{ type: 'attaque', solution }];
    if (this.coeurs === 0) evenements.push(this.finir(false));
    return evenements;
  }

  private finir(victoire: boolean): EvenementDuel {
    this.terminee = true;
    this.question = null;
    // Un cœur regagné n'efface pas le coup reçu.
    return { type: 'fin', victoire, etoiles: etoilesDuCombat(victoire, this.coups, this.erreurs) };
  }
}
