// Outils d'affichage communs : création d'éléments, boucle d'animation avec l'horloge du jeu, particules, icônes.
import { t } from '../../langue';
import { nomSurDeuxLignes, type Notation } from '../../music/notation';
import type { NomNote } from '../../music/notes';
import { noteDePosition, type Position } from '../../music/manche';
import type { PartieJeu } from './journal';
import type { ProgressionJeux } from './progression';
import type { Sons } from './sons';

export interface App {
  progression: ProgressionJeux;
  sons: Sons;
  sauver(): void;
  accueil(): void;
  /** Réponse du duel, comptée dans les statistiques du mode 1 (même exercice : nom → case). */
  statistique(position: Position, juste: boolean, tempsMs: number): void;
  ranger(partie: PartieJeu): void;
  /** Télécharge le journal ; `nombreParties` : ce qu'il contient. */
  exporterJournal(): void;
  nombreParties(): number;
}
/** Un écran remplit la racine et renvoie de quoi s'arrêter. */
export type Ecran = (racine: HTMLElement, app: App) => () => void;

type Enfant = Node | string | null | undefined | false;
/** Crée un élément. `props` : attributs ; « on… » : écouteurs. Le texte n'est jamais lu comme du HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  nom: K,
  props: Record<string, unknown> = {},
  ...enfants: Enfant[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(nom);
  for (const [cle, valeur] of Object.entries(props)) {
    if (cle.startsWith('on')) el.addEventListener(cle.slice(2), valeur as EventListener);
    else if (valeur === true) el.setAttribute(cle, '');
    else if (valeur !== false && valeur !== null && valeur !== undefined) el.setAttribute(cle, String(valeur));
  }
  el.append(...enfants.filter((e): e is Node | string => e !== null && e !== undefined && e !== false));
  return el;
}

const TRACES = {
  retour: 'M15 5l-7 7 7 7',
  pause: 'M8 5v14M16 5v14',
  lecture: 'M7 4l13 8-13 8z',
  son: 'M4 9v6h4l6 5V4L8 9zM17.5 8.5a5 5 0 010 7',
  muet: 'M4 9v6h4l6 5V4L8 9zM18 9l5 6M23 9l-5 6',
  etoile: 'M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z',
  coeur:
    'M12 20.5C3 14 2.5 9.500 4.200 6.800 6.200 3.700 10.200 4.200 12 7.500c1.800-3.300 5.800-3.800 7.800-.7 1.700 2.700 1.200 7.200-7.800 13.700z',
  cadenas: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
  coche: 'M4 12.500l5.500 5.500L20 6.500',
  reglages:
    'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM8 14.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z',
  micro: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5.500 11a6.500 6.500 0 0013 0M12 17.500V21M8.500 21h7',
  diapason: 'M8 3v6a4 4 0 008 0V3M12 13v8',
  bouclier: 'M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z',
} as const;
export type NomIcone = keyof typeof TRACES;
export function icone(nom: NomIcone, plein = false): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `icone${plein ? ' pleine' : ''}`);
  svg.setAttribute('aria-hidden', 'true');
  const trace = document.createElementNS(ns, 'path');
  trace.setAttribute('d', TRACES[nom]);
  svg.append(trace);
  return svg;
}
export function rangeeEtoiles(n: number, sur = 3): HTMLElement {
  const el = h('span', {
    class: 'etoiles',
    role: 'img',
    'aria-label': t(`${n} étoile${n > 1 ? 's' : ''} sur ${sur}`, `${n} out of ${sur} stars`),
  });
  for (let i = 0; i < sur; i++) {
    const e = icone('etoile', true);
    if (i < n) e.classList.add('gagnee');
    el.append(e);
  }
  return el;
}

let notation: Notation = 'les-deux';
/** Notation des réglages de l'application, fixée à l'ouverture des jeux. */
export function definirNotation(n: Notation): void {
  notation = n;
}
/** Nom pour les places étroites : « Do », ou « C » en anglais et en notation anglo-saxonne. */
export const nomCourt = (nom: NomNote): string => nomSurDeuxLignes(nom, notation).haut;
/** Nom sur deux lignes, comme dans l'application : « Do » et « C » dessous, selon la notation. */
export function nomDouble(nom: NomNote): HTMLElement {
  const { haut, bas } = nomSurDeuxLignes(nom, notation);
  return h('span', { class: 'nom-note' }, h('b', {}, haut), bas !== null && h('small', {}, bas));
}
/** « Mi (corde 6, case 0), … » : notes à revoir, à la fin d'une partie. */
export const listePositions = (positions: readonly Position[]): string =>
  positions
    .map((p) => {
      const nom = nomCourt(noteDePosition(p).nom);
      return t(`${nom} (corde ${p.corde}, case ${p.case})`, `${nom} (string ${p.corde}, fret ${p.case})`);
    })
    .join(', ');
/** Remonte en haut de l'écran (les jeux défilent dans leur cadre). */
export function remonter(racine: HTMLElement): void {
  if (racine.parentElement) racine.parentElement.scrollTop = 0;
}
export const mouvementReduit = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Boucle {
  /** Temps du jeu en ms : il s'arrête en pause et quand la page est cachée. */
  readonly t: number;
  pause: boolean;
  arreter(): void;
}
/** Image par image ; un trou de plus de 100 ms (onglet caché) ne compte pas dans le temps du jeu. */
export function lancerBoucle(image: (t: number, dt: number) => void): Boucle {
  let avant: number | null = null;
  let id = 0;
  const boucle = {
    t: 0,
    pause: false,
    arreter: () => cancelAnimationFrame(id),
  };
  const tour = (maintenant: number) => {
    const dt = avant === null || boucle.pause ? 0 : Math.min(100, maintenant - avant);
    avant = maintenant;
    boucle.t += dt;
    id = requestAnimationFrame(tour);
    image(boucle.t, dt);
  };
  id = requestAnimationFrame(tour);
  return boucle;
}

/** Ajuste un canvas à sa taille affichée ; renvoie son contexte en pixels CSS. */
export function preparer(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; l: number; h: number } {
  const ratio = Math.min(2, devicePixelRatio || 1);
  const l = canvas.clientWidth;
  const haut = canvas.clientHeight;
  if (canvas.width !== Math.round(l * ratio) || canvas.height !== Math.round(haut * ratio)) {
    canvas.width = Math.round(l * ratio);
    canvas.height = Math.round(haut * ratio);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, l, h: haut };
}

/** Suite de nombres dans [0, 1[ toujours identique pour une graine : décors stables d'une image à l'autre. */
export function suite(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Particule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  vie: number;
  duree: number;
  taille: number;
  couleur: string;
}
export class Particules {
  liste: Particule[] = [];
  gerbe(x: number, y: number, n: number, couleurs: readonly string[], force: number, g = 0, taille = 3): void {
    const combien = mouvementReduit() ? Math.ceil(n / 4) : n;
    for (let i = 0; i < combien; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = force * (0.3 + Math.random() * 0.7);
      this.liste.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g,
        vie: 0,
        duree: 350 + Math.random() * 500,
        taille: taille * (0.5 + Math.random() * 0.8),
        couleur: couleurs[i % couleurs.length]!,
      });
    }
  }
  dessiner(ctx: CanvasRenderingContext2D, dt: number, rond = false): void {
    const s = dt / 1000;
    this.liste = this.liste.filter((p) => (p.vie += dt) < p.duree);
    for (const p of this.liste) {
      p.vy += p.g * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      ctx.globalAlpha = 1 - p.vie / p.duree;
      ctx.fillStyle = p.couleur;
      if (rond) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.taille / 2, 0, 7);
        ctx.fill();
      } else ctx.fillRect(p.x - p.taille / 2, p.y - p.taille / 2, p.taille, p.taille);
    }
    ctx.globalAlpha = 1;
  }
}

/** Boutons communs aux trois jeux. */
export function boutonIcone(nom: NomIcone, libelle: string, onclick: () => void): HTMLButtonElement {
  return h('button', { type: 'button', class: 'rond', 'aria-label': libelle, onclick }, icone(nom, nom === 'lecture'));
}
export function boutonSon(app: App): HTMLButtonElement {
  const b = h('button', { type: 'button', class: 'rond', 'aria-label': t('Son', 'Sound') });
  const peindre = () => {
    b.replaceChildren(icone(app.sons.actif ? 'son' : 'muet'));
    b.setAttribute('aria-pressed', String(app.sons.actif));
  };
  b.addEventListener('click', () => {
    app.sons.actif = app.progression.son = !app.sons.actif;
    app.sauver();
    peindre();
  });
  peindre();
  return b;
}
/** Pause : arrête l'horloge et couvre l'écran, manche compris. */
export function ouvrirPause(racine: HTMLElement, boucle: Boucle, quitter: () => void): void {
  if (boucle.pause) return;
  boucle.pause = true;
  const voile = h(
    'div',
    { class: 'voile opaque', role: 'dialog', 'aria-label': 'Pause' },
    h('h2', {}, t('Pause', 'Paused')),
    h(
      'button',
      {
        type: 'button',
        class: 'action',
        onclick: () => {
          voile.remove();
          boucle.pause = false;
        },
      },
      t('Reprendre', 'Resume'),
    ),
    h('button', { type: 'button', class: 'action discrete', onclick: quitter }, t('Quitter la partie', 'Quit game')),
  );
  racine.append(voile);
  voile.querySelector('button')!.focus();
}

/** Remplace l'écran affiché dans le cadre des jeux par un écran vide, en haut. */
export function nouvelleRacine(cadre: HTMLElement): HTMLElement {
  const racine = h('div', {});
  cadre.replaceChildren(racine);
  cadre.scrollTop = 0;
  return racine;
}
