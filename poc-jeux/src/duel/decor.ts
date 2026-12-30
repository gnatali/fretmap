// Décors des trois mondes du duel, en pixels : dégradé tramé, plans successifs, sol. Dessinés une fois par taille.
import { suite } from '../commun/ui';
import { Toile } from './sprites';

const TRAME = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
function ciel(t: Toile, couleurs: readonly string[], bas: number): void {
  for (let y = 0; y < bas; y++)
    for (let x = 0; x < t.l; x++) {
      const v = (y / bas) * (couleurs.length - 1);
      const n = Math.min(couleurs.length - 1, Math.floor(v) + (v % 1 > TRAME[(y % 4) * 4 + (x % 4)]! ? 1 : 0));
      t.pt(x, y, couleurs[n]!);
    }
}
/** Hauteur du sol, en part de la scène. */
export const SOL = 0.8;

function foret(t: Toile): void {
  const sol = Math.round(t.h * SOL);
  const r = suite(7);
  ciel(t, ['#1d3b5c', '#2f6a78', '#6fae8c', '#f2d489', '#f7b267'], sol);
  t.ell(t.l * 0.66, sol * 0.62, 13, 13, '#fff1b8');
  for (let i = 0; i < 9; i++) {
    const x = i * (t.l / 8);
    t.poly(
      [
        [x - 16, sol],
        [x, sol - 22 - r() * 12],
        [x + 17, sol],
      ],
      '#5b9a86',
    );
  }
  // Arbres en forme de mécaniques d'accordage : un ovale sur une tige.
  const arbre = (x: number, haut: number, rx: number, c: string, clair: string, tronc: string) => {
    t.rect(x - 1, sol - haut, 3, haut, tronc);
    t.ell(x, sol - haut, rx, rx * 0.72, c);
    t.ell(x - rx * 0.25, sol - haut - rx * 0.2, rx * 0.55, rx * 0.32, clair);
  };
  for (let i = 0; i < 9; i++)
    arbre(Math.round(i * (t.l / 8) + r() * 6), 22 + r() * 16, 9, '#2f7a68', '#3f957a', '#1f4f4a');
  for (const [k, haut] of [
    [0.02, 50],
    [0.98, 56],
    [0.52, 44],
  ] as const)
    arbre(Math.round(t.l * k), haut, 15, '#1c5a4e', '#2b7560', '#3a2a2e');
  t.rect(0, sol, t.l, t.h - sol, '#3f7a3a');
  t.rect(0, sol, t.l, 2, '#8fc95a');
  for (let i = 0; i < t.l * 0.8; i++) t.pt(r() * t.l, sol + 3 + r() * (t.h - sol), r() > 0.5 ? '#5c9c46' : '#2d5c33');
  for (let i = 0; i < 26; i++) t.ligne(r() * t.l, sol, r() * 2 + r() * t.l * 0, sol, '#8fc95a');
  for (let i = 0; i < t.l; i += 3) t.rect(i, sol - Math.round(r() * 3), 1, 3, '#8fc95a');
}

function forges(t: Toile): void {
  const sol = Math.round(t.h * SOL);
  const r = suite(21);
  ciel(t, ['#1c0f24', '#4a1530', '#8f2436', '#d9502f', '#f79a3e'], sol);
  const m = t.l * 0.55;
  t.poly(
    [
      [m - 50, sol],
      [m - 9, sol * 0.3],
      [m + 9, sol * 0.3],
      [m + 52, sol],
    ],
    '#4a1a35',
  );
  t.poly(
    [
      [m + 3, sol * 0.3],
      [m + 9, sol * 0.3],
      [m + 52, sol],
      [m + 16, sol],
    ],
    '#331027',
  );
  t.poly(
    [
      [m - 9, sol * 0.3],
      [m + 9, sol * 0.3],
      [m + 4, sol * 0.42],
      [m + 1, sol * 0.36],
      [m - 3, sol * 0.52],
      [m - 5, sol * 0.36],
    ],
    '#ffc24a',
  );
  for (let i = 0; i < 6; i++) t.ell(m + (r() - 0.3) * 40, sol * (0.05 + r() * 0.2), 9 + r() * 8, 4, '#5e1c38');
  // Murs d'amplis de part et d'autre.
  const pile = (x: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const y = sol - (i + 1) * 15;
      t.rect(x, y, 22, 15, '#1d1226');
      t.rect(x + 1, y + 1, 20, 1, '#54395c');
      t.rect(x + 2, y + 3, 18, 2, '#c98a3a');
      t.ell(x + 7, y + 9.5, 4, 4, '#3a2542');
      t.ell(x + 15, y + 9.5, 4, 4, '#3a2542');
      t.pt(x + 7, y + 9, '#ff7a3a');
      t.pt(x + 15, y + 9, '#ff7a3a');
    }
  };
  pile(-6, 4);
  pile(17, 2);
  pile(t.l - 17, 5);
  t.rect(0, sol, t.l, t.h - sol, '#2b1626');
  t.rect(0, sol, t.l, 2, '#7a3a44');
  for (let x = 0; x < t.l; x++) {
    const y = sol + 8 + Math.round(Math.sin(x / 9) * 2);
    t.rect(x, y, 1, 4, '#ff7a2e');
    t.pt(x, y, '#ffd84a');
  }
  for (let i = 0; i < t.l * 0.4; i++) t.pt(r() * t.l, sol + 2 + r() * (t.h - sol), '#4c2638');
}

function pics(t: Toile): void {
  const sol = Math.round(t.h * SOL);
  const r = suite(33);
  ciel(t, ['#0d1238', '#1d2563', '#3d3f94', '#7a67bf', '#c9a3dc'], sol);
  for (let i = 0; i < 40; i++) t.pt(r() * t.l, r() * sol * 0.6, r() > 0.7 ? '#ffffff' : '#9fb0f0');
  for (let x = 0; x < t.l; x++) {
    const y = sol * 0.2 + Math.sin(x / 13) * 5 + Math.sin(x / 5) * 1.5;
    for (let k = 0; k < 15; k++)
      if (TRAME[((y + k) & 3) * 4 + (x & 3)]! > k / 15) t.pt(x, y + k, k < 5 ? '#7df0c8' : '#4aa3c8');
  }
  const pic = (x: number, haut: number, l: number, c: string, o: string, neige: string) => {
    t.poly(
      [
        [x - l, sol],
        [x, sol - haut],
        [x + l, sol],
      ],
      c,
    );
    t.poly(
      [
        [x, sol - haut],
        [x + l, sol],
        [x + l * 0.25, sol],
      ],
      o,
    );
    t.poly(
      [
        [x, sol - haut],
        [x + l * 0.3, sol - haut * 0.7],
        [x + 3, sol - haut * 0.76],
        [x - 2, sol - haut * 0.64],
        [x - l * 0.3, sol - haut * 0.7],
      ],
      neige,
    );
  };
  pic(t.l * 0.15, 44, 30, '#5a5aa8', '#47478f', '#dfe6ff');
  pic(t.l * 0.88, 50, 34, '#5a5aa8', '#47478f', '#dfe6ff');
  pic(t.l * 0.52, 34, 34, '#7473bd', '#5e5da8', '#ffffff');
  t.rect(0, sol, t.l, t.h - sol, '#cddcf7');
  t.rect(0, sol, t.l, 2, '#ffffff');
  for (let i = 0; i < t.l * 0.5; i++) t.rect(r() * t.l, sol + 3 + r() * (t.h - sol), 3, 1, '#a5bce8');
}

const DECORS = [foret, forges, pics] as const;
export function dessinerDecor(monde: number, l: number, h: number): HTMLCanvasElement {
  const t = new Toile(Math.max(1, l), Math.max(1, h));
  DECORS[monde]!(t);
  return t.canvas();
}
/** Ce qui flotte dans l'air de chaque monde : pollen, braises, neige. */
export const AIR = [
  { couleur: '#fff1b8', vx: 5, vy: -2 },
  { couleur: '#ffb03a', vx: 3, vy: -14 },
  { couleur: '#ffffff', vx: -5, vy: 11 },
] as const;
