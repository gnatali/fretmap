// Personnages du duel, dessinés pixel par pixel avec quelques formes simples puis détourés. Aucun fichier d'image.
import type { Monstre } from './regles';

type Couleur = string;

export class Toile {
  readonly px: (Couleur | null)[];
  constructor(
    readonly l: number,
    readonly h: number,
  ) {
    this.px = new Array<Couleur | null>(l * h).fill(null);
  }
  pt(x: number, y: number, c: Couleur | null): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.l && y < this.h) this.px[y * this.l + x] = c;
  }
  lire(x: number, y: number): Couleur | null {
    return x >= 0 && y >= 0 && x < this.l && y < this.h ? this.px[y * this.l + x]! : null;
  }
  rect(x: number, y: number, l: number, h: number, c: Couleur | null): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) this.pt(x + i, y + j, c);
  }
  /** Ellipse pleine de centre (cx, cy) ; `si` limite le dessin (ombres posées dans une forme). */
  ell(cx: number, cy: number, rx: number, ry: number, c: Couleur | null, si?: (x: number, y: number) => boolean): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.02 && (!si || si(x, y))) this.pt(x, y, c);
  }
  ligne(x1: number, y1: number, x2: number, y2: number, c: Couleur, e = 1): void {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) {
      const x = x1 + ((x2 - x1) * i) / n;
      const y = y1 + ((y2 - y1) * i) / n;
      this.rect(Math.round(x), Math.round(y), e, e, c);
    }
  }
  poly(points: readonly (readonly [number, number])[], c: Couleur, si?: (x: number, y: number) => boolean): void {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.l; x++) {
        let dedans = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i]!;
          const [xj, yj] = points[j]!;
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
        }
        if (dedans && (!si || si(x, y))) this.pt(x, y, c);
      }
  }
  /** Liseré d'un pixel autour de la silhouette. */
  contour(c: Couleur): this {
    const plein = this.px.map((p) => p !== null);
    const est = (x: number, y: number) => x >= 0 && y >= 0 && x < this.l && y < this.h && plein[y * this.l + x];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.l; x++)
        if (!est(x, y) && (est(x - 1, y) || est(x + 1, y) || est(x, y - 1) || est(x, y + 1))) this.pt(x, y, c);
    return this;
  }
  canvas(): HTMLCanvasElement {
    const el = document.createElement('canvas');
    el.width = this.l;
    el.height = this.h;
    const ctx = el.getContext('2d')!;
    this.px.forEach((c, i) => {
      if (!c) return;
      ctx.fillStyle = c;
      ctx.fillRect(i % this.l, Math.floor(i / this.l), 1, 1);
    });
    return el;
  }
}

const NOIR = '#170f1e';
const BLANC = '#fff6e0';

function yeux(t: Toile, x1: number, x2: number, y: number, r: number, pupille = NOIR, fond = BLANC): void {
  for (const x of [x1, x2]) {
    t.ell(x, y, r, r, fond);
    t.rect(
      Math.round(x - r / 2) - 1,
      Math.round(y - r / 2) + 1,
      Math.max(2, Math.round(r)),
      Math.max(2, Math.round(r)),
      pupille,
    );
  }
}
/** Sourcils en colère, inclinés vers le milieu. */
function colere(t: Toile, x1: number, x2: number, y: number, c: Couleur): void {
  t.ligne(x1 - 3, y - 2, x1 + 3, y + 1, c, 2);
  t.ligne(x2 + 3, y - 2, x2 - 3, y + 1, c, 2);
}
function crocs(t: Toile, x: number, y: number, l: number, h: number, pas: number): void {
  t.rect(x, y, l, h, '#3a0f22');
  for (let i = 0; i < l; i += pas) {
    t.ligne(x + i, y, x + i + pas - 2, y, BLANC);
    t.pt(x + i + Math.floor((pas - 1) / 2), y + 1, BLANC);
    t.ligne(x + i + 1, y + h - 1, x + i + pas - 1, y + h - 1, BLANC);
    t.pt(x + i + Math.floor(pas / 2), y + h - 2, BLANC);
  }
}

/** Deux croches liées, montées sur des jambes. */
function croche(): Toile {
  const t = new Toile(40, 40);
  const c = '#6a4be0';
  const o = '#4630a8';
  const l = '#a48bff';
  t.poly(
    [
      [10, 5],
      [36, 1],
      [36, 8],
      [10, 12],
    ],
    c,
  );
  t.ligne(11, 5, 35, 1, l);
  t.rect(10, 9, 3, 18, c);
  t.rect(33, 6, 3, 18, c);
  t.rect(12, 11, 1, 14, o);
  t.rect(35, 8, 1, 14, o);
  t.ell(9, 27, 8, 7, c);
  t.ell(29, 25, 8, 7, c);
  t.ell(10, 30, 7, 4, o, (x, y) => t.lire(x, y) === c);
  t.ell(30, 28, 7, 4, o, (x, y) => t.lire(x, y) === c);
  t.ligne(4, 23, 7, 21, l, 2);
  t.ligne(24, 21, 27, 19, l, 2);
  yeux(t, 9, 29, 26, 3);
  colere(t, 9, 29, 21, NOIR);
  t.rect(6, 31, 6, 1, NOIR);
  t.rect(27, 29, 6, 1, NOIR);
  t.ligne(9, 34, 7, 37, o, 2);
  t.rect(4, 37, 5, 2, '#f2a33a');
  t.ligne(29, 32, 31, 37, o, 2);
  t.rect(29, 37, 6, 2, '#f2a33a');
  return t.contour(NOIR);
}

/** Troll en forme de médiator. */
function mediatroll(): Toile {
  const t = new Toile(42, 42);
  const c = '#e5533d';
  const o = '#a82f35';
  const l = '#ff9a6b';
  t.ell(21, 13, 17, 10, c);
  t.poly(
    [
      [4, 13],
      [38, 13],
      [24, 37],
      [18, 37],
    ],
    c,
  );
  t.poly(
    [
      [30, 6],
      [38, 12],
      [24, 37],
      [21, 37],
      [30, 20],
    ],
    o,
    (x, y) => t.lire(x, y) === c,
  );
  t.ell(13, 7, 6, 2, l);
  t.poly(
    [
      [6, 6],
      [2, 0],
      [12, 4],
    ],
    '#f4d9a0',
  );
  t.poly(
    [
      [36, 6],
      [40, 0],
      [30, 4],
    ],
    '#f4d9a0',
  );
  yeux(t, 14, 28, 14, 4);
  colere(t, 14, 28, 9, '#5c1420');
  crocs(t, 14, 22, 15, 6, 5);
  t.ligne(4, 20, 1, 28, c, 3);
  t.ligne(35, 20, 38, 28, o, 3);
  t.rect(0, 29, 5, 3, l);
  t.rect(37, 29, 5, 3, c);
  t.rect(14, 38, 6, 3, o);
  t.rect(23, 38, 6, 3, o);
  return t.contour(NOIR);
}

/** Chauve-souris au bec de trompette bouchée. */
function sourdine(): Toile {
  const t = new Toile(52, 36);
  const c = '#33a08c';
  const o = '#1f6b68';
  const l = '#7fe0b8';
  t.poly(
    [
      [20, 14],
      [8, 3],
      [1, 8],
      [0, 24],
      [6, 19],
      [10, 25],
      [14, 20],
      [20, 26],
    ],
    o,
  );
  t.poly(
    [
      [32, 14],
      [44, 3],
      [51, 8],
      [52, 24],
      [46, 19],
      [42, 25],
      [38, 20],
      [32, 26],
    ],
    o,
  );
  t.ligne(20, 15, 8, 4, c);
  t.ligne(8, 4, 6, 18, c);
  t.ligne(32, 15, 44, 4, c);
  t.ligne(44, 4, 46, 18, c);
  t.poly(
    [
      [18, 10],
      [17, 1],
      [24, 7],
    ],
    c,
  );
  t.poly(
    [
      [34, 10],
      [35, 1],
      [28, 7],
    ],
    c,
  );
  t.ell(26, 18, 10, 12, c);
  t.ell(29, 23, 8, 8, o, (x, y) => t.lire(x, y) === c);
  t.ell(22, 11, 4, 2, l);
  yeux(t, 21, 31, 15, 3.4, NOIR, '#ffe27a');
  colere(t, 21, 31, 10, NOIR);
  crocs(t, 21, 21, 11, 5, 5);
  t.rect(20, 30, 3, 3, '#f2a33a');
  t.rect(29, 30, 3, 3, '#f2a33a');
  return t.contour(NOIR);
}

/** Métronome hanté : l'aiguille est dessinée à part, elle bat. */
function metronome(): Toile {
  const t = new Toile(38, 44);
  const c = '#b8703a';
  const o = '#7c4226';
  const l = '#e8a861';
  t.poly(
    [
      [13, 2],
      [25, 2],
      [35, 36],
      [3, 36],
    ],
    c,
  );
  t.poly(
    [
      [21, 2],
      [25, 2],
      [35, 36],
      [27, 36],
    ],
    o,
  );
  t.poly(
    [
      [15, 6],
      [23, 6],
      [28, 25],
      [10, 25],
    ],
    '#2a1a2e',
  );
  for (let i = 0; i < 5; i++) t.rect(17, 8 + i * 3, 4, 1, '#d9c08a');
  t.rect(1, 36, 36, 5, o);
  t.rect(1, 36, 36, 1, l);
  yeux(t, 14, 24, 19, 3.4, '#a3162e', '#ffe27a');
  crocs(t, 11, 28, 16, 6, 4);
  t.rect(5, 41, 6, 2, NOIR);
  t.rect(27, 41, 6, 2, NOIR);
  return t.contour(NOIR);
}

/** Petite flamme échappée d'un ampli. */
function braise(): Toile {
  const t = new Toile(36, 42);
  t.poly(
    [
      [18, 0],
      [23, 9],
      [28, 6],
      [34, 24],
      [29, 37],
      [18, 40],
      [7, 37],
      [2, 24],
      [7, 10],
      [11, 14],
    ],
    '#e8432e',
  );
  t.ell(18, 28, 14, 12, '#e8432e');
  t.poly(
    [
      [18, 9],
      [22, 17],
      [27, 16],
      [30, 28],
      [18, 38],
      [6, 28],
      [10, 18],
      [13, 20],
    ],
    '#ff9a2e',
  );
  t.ell(18, 30, 10, 8, '#ffd84a');
  yeux(t, 13, 23, 26, 3.2);
  colere(t, 13, 23, 21, '#8a1c1c');
  t.rect(14, 32, 9, 3, '#8a1c1c');
  t.pt(15, 32, BLANC);
  t.pt(21, 32, BLANC);
  return t.contour('#4a0f1e');
}

/** Fantôme du larsen, traversé par une onde. */
function larsen(): Toile {
  const t = new Toile(42, 44);
  const c = '#d6ecff';
  const o = '#8fb4e8';
  t.ell(21, 17, 15, 15, c);
  t.rect(6, 17, 31, 18, c);
  for (let i = 0; i < 4; i++) t.ell(9.5 + i * 7.7, 36, 4, 5, c);
  t.ell(31, 25, 7, 16, o, (x, y) => t.lire(x, y) === c);
  t.ligne(1, 22, 5, 27, c, 3);
  t.ligne(37, 27, 40, 21, o, 3);
  t.ell(14, 16, 3.5, 5, '#2a2f6b');
  t.ell(26, 16, 3.5, 5, '#2a2f6b');
  t.rect(14, 13, 2, 2, '#7df0ff');
  t.rect(26, 13, 2, 2, '#7df0ff');
  t.ell(20, 27, 5, 4, '#2a2f6b');
  for (let x = 8; x < 35; x++) t.pt(x, 34 + Math.round(Math.sin(x * 0.9) * 2), '#ff5fa2');
  return t.contour('#2a2f6b');
}

/** Boss 1 : ampli à lampes qui mord. */
function ampli(): Toile {
  const t = new Toile(64, 60);
  const c = '#4a3550';
  const o = '#2c1f36';
  t.rect(4, 6, 56, 46, c);
  t.rect(50, 6, 10, 46, o);
  t.rect(4, 6, 56, 2, '#7d5f86');
  t.rect(7, 10, 47, 8, '#e0b05a');
  t.rect(7, 16, 47, 2, '#a3713a');
  for (let i = 0; i < 5; i++) {
    t.ell(12 + i * 8, 13.5, 2.2, 2.2, NOIR);
    t.pt(12 + i * 8, 12, BLANC);
  }
  t.rect(50, 12, 3, 3, '#ff3b3b');
  t.rect(7, 20, 47, 30, '#8a2f45');
  for (let y = 20; y < 50; y += 2) for (let x = 7 + ((y / 2) % 2); x < 54; x += 2) t.pt(x, y, '#6e2239');
  yeux(t, 19, 42, 27, 5.5, NOIR, '#ffe27a');
  colere(t, 19, 42, 21, NOIR);
  t.ligne(13, 19, 25, 23, NOIR, 3);
  t.ligne(48, 19, 36, 23, NOIR, 3);
  crocs(t, 10, 35, 41, 13, 6);
  t.poly(
    [
      [24, 44],
      [38, 44],
      [41, 54],
      [31, 58],
      [22, 54],
    ],
    '#ff6f86',
  );
  t.ligne(31, 45, 31, 54, '#c43f5e');
  t.rect(22, 2, 20, 3, o);
  t.rect(22, 2, 2, 5, o);
  t.rect(40, 2, 2, 5, o);
  t.rect(8, 52, 9, 6, o);
  t.rect(46, 52, 9, 6, o);
  return t.contour(NOIR);
}

/** Boss 2 : grosse caisse cerclée de fer. */
function caisse(): Toile {
  const t = new Toile(66, 62);
  t.ell(33, 32, 29, 27, '#c23b3b');
  t.ell(37, 36, 25, 23, '#8a2436');
  t.ell(33, 32, 25, 23, '#e8b34a');
  t.ell(33, 32, 23, 21, '#f6e3c0');
  t.ell(38, 38, 18, 15, '#e0c08f', (x, y) => t.lire(x, y) === '#f6e3c0');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    t.rect(33 + Math.cos(a) * 27 - 1, 32 + Math.sin(a) * 25 - 1, 4, 4, '#ffe9a8');
  }
  yeux(t, 24, 43, 25, 5.5, '#a3162e', '#ffffff');
  t.ligne(17, 16, 29, 21, NOIR, 3);
  t.ligne(50, 16, 38, 21, NOIR, 3);
  crocs(t, 17, 35, 33, 11, 6);
  t.poly(
    [
      [13, 16],
      [2, 1],
      [21, 9],
    ],
    '#f4d9a0',
  );
  t.poly(
    [
      [53, 16],
      [64, 1],
      [45, 9],
    ],
    '#f4d9a0',
  );
  t.ligne(3, 34, 0, 52, '#7c4226', 3);
  t.ell(3, 54, 4, 4, '#f4d9a0');
  t.ligne(61, 34, 62, 50, '#7c4226', 3);
  t.ell(62, 53, 4, 4, '#f4d9a0');
  t.rect(18, 57, 9, 4, '#5c1f2e');
  t.rect(41, 57, 9, 4, '#5c1f2e');
  return t.contour(NOIR);
}

/** Boss 3 : chef d'orchestre squelette. */
function maestro(): Toile {
  const t = new Toile(66, 68);
  const os = '#f3ead2';
  const ombre = '#b9a98e';
  t.poly(
    [
      [33, 28],
      [52, 36],
      [58, 66],
      [8, 66],
      [14, 36],
    ],
    '#28204a',
  );
  t.poly(
    [
      [42, 30],
      [52, 36],
      [58, 66],
      [46, 66],
    ],
    '#181233',
  );
  t.poly(
    [
      [27, 32],
      [39, 32],
      [35, 60],
      [31, 60],
    ],
    '#efe6ff',
  );
  t.poly(
    [
      [33, 36],
      [26, 33],
      [26, 40],
    ],
    '#c2274b',
  );
  t.poly(
    [
      [33, 36],
      [40, 33],
      [40, 40],
    ],
    '#c2274b',
  );
  t.ell(33, 18, 14, 13, os);
  t.rect(25, 25, 17, 9, os);
  t.ell(41, 21, 6, 10, ombre, (x, y) => t.lire(x, y) === os);
  t.ell(27, 19, 4, 4.5, NOIR);
  t.ell(39, 19, 4, 4.5, NOIR);
  t.rect(26, 18, 3, 3, '#7df0ff');
  t.rect(38, 18, 3, 3, '#7df0ff');
  t.poly(
    [
      [33, 23],
      [36, 27],
      [31, 27],
    ],
    NOIR,
  );
  for (let i = 0; i < 5; i++) t.rect(26 + i * 3, 29, 2, 4, NOIR);
  for (const [x, y] of [
    [18, 10],
    [22, 7],
    [29, 5],
    [37, 5],
    [44, 7],
    [48, 11],
  ] as const)
    t.ell(x, y, 5, 4, '#e9e4ff');
  t.ell(47, 13, 4, 5, '#b4a8dd');
  t.ell(19, 14, 4, 5, '#e9e4ff');
  t.ligne(14, 38, 5, 30, '#28204a', 5);
  t.ell(5, 28, 3.5, 3.5, os);
  t.ligne(4, 26, 1, 6, '#ffe27a', 2);
  t.ligne(52, 38, 60, 46, '#181233', 5);
  t.ell(62, 49, 3.5, 3.5, ombre);
  return t.contour(NOIR);
}

const DESSINS: Record<Monstre, () => Toile> = {
  croche,
  mediatroll,
  sourdine,
  metronome,
  braise,
  larsen,
  ampli,
  caisse,
  maestro,
};
export const dessinerMonstre = (m: Monstre): HTMLCanvasElement => DESSINS[m]().canvas();

/** Le guitariste, tourné vers la droite. `bras` : 0 au repos, 1 quand il gratte. */
export function dessinerHeros(bras: 0 | 1, guitare = '#e8432e'): HTMLCanvasElement {
  const t = new Toile(46, 46);
  const peau = '#f0b98a';
  const veste = '#2d4f8f';
  const vesteO = '#1c3263';
  t.rect(13, 33, 6, 9, '#2a2338');
  t.rect(21, 33, 6, 9, '#3a3150');
  t.rect(11, 41, 8, 3, '#f2ead8');
  t.rect(21, 41, 8, 3, '#f2ead8');
  t.poly(
    [
      [11, 19],
      [28, 19],
      [29, 35],
      [10, 35],
    ],
    veste,
  );
  t.rect(10, 21, 5, 14, vesteO);
  t.rect(20, 19, 4, 8, '#f2ead8');
  t.ell(20, 12, 8, 7.5, peau);
  t.rect(13, 12, 4, 6, '#d6946a');
  t.poly(
    [
      [10, 13],
      [8, 4],
      [13, 6],
      [14, 0],
      [19, 4],
      [24, 0],
      [25, 5],
      [31, 5],
      [28, 10],
      [18, 9],
      [14, 14],
    ],
    '#d9304f',
  );
  t.ligne(14, 2, 15, 7, '#ff7a86');
  t.ligne(24, 2, 23, 6, '#ff7a86');
  t.rect(23, 11, 2, 3, NOIR);
  t.rect(22, 16, 4, 1, '#8a3b2e');
  // Guitare : caisse à gauche, manche vers le haut à droite.
  t.ell(15, 30, 7, 5.5, guitare);
  t.ell(22, 27, 5, 5, guitare);
  t.poly(
    [
      [9, 31],
      [22, 32],
      [15, 37],
    ],
    '#9c2430',
    (x, y) => t.lire(x, y) === guitare,
  );
  t.ell(20, 28, 2, 2, NOIR);
  t.ligne(24, 25, 40, 17, '#8a5a34', 3);
  t.ligne(24, 25, 40, 17, '#d9b27a', 1);
  t.rect(39, 14, 5, 5, '#5c3a26');
  t.pt(41, 13, BLANC);
  t.pt(44, 15, BLANC);
  // Bras : la main droite gratte, la gauche tient le manche.
  if (bras) t.ligne(12, 22, 20, 32, vesteO, 4);
  else t.ligne(12, 22, 18, 26, vesteO, 4);
  t.rect(bras ? 20 : 19, bras ? 32 : 26, 4, 3, peau);
  t.ligne(27, 21, 32, 22, veste, 3);
  t.rect(32, 20, 4, 4, peau);
  return t.contour(NOIR).canvas();
}
