// Ciel des constellations : nuit, voie lactée, montagnes et observatoire, étoiles allumées, traits qui les relient.
import type { Position } from '../../music/manche';
import { NOMS_NOTES, type NomNote } from '../../music/notes';
import { memePosition } from '../commun/maitrise';
import { Particules, preparer, suite } from '../commun/ui';
import { etoilesDe, liens, type FormeOctave, type Lien } from './regles';

/** Une teinte d'étoile par note, dans l'ordre chromatique. */
const TEINTES = [
  '#ffd98a',
  '#ffc27a',
  '#ffab8a',
  '#ff9db0',
  '#f5a3dc',
  '#d5adff',
  '#b3b8ff',
  '#9cd0ff',
  '#92e6f2',
  '#96efcf',
  '#b8f0a4',
  '#e6ef94',
];
export const teinteDe = (nom: NomNote): string => TEINTES[NOMS_NOTES.indexOf(nom)]!;

/** Durée du tracé des liens. */
export const TRACE_MS = 900;
/** Durée de l'éclat d'une étoile qui sonne. */
const ECLAT_MS = 700;

interface Point {
  x: number;
  y: number;
}
/** Octave en trait plein avec un halo, même hauteur en pointillé. */
function tracerLien(ctx: CanvasRenderingContext2D, lien: Lien, a: Point, b: Point): void {
  const octave = lien.sorte === 'octave';
  ctx.setLineDash(octave ? [] : [1, 7]);
  for (const [epaisseur, alpha] of octave ? [[9, 0.2] as const, [2.5, 1] as const] : [[2.5, 0.9] as const]) {
    ctx.save();
    ctx.lineWidth = epaisseur;
    ctx.globalAlpha *= alpha;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.setLineDash([]);
}

export function etoile(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, couleur: string, t = 0): void {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  halo.addColorStop(0, `${couleur}cc`);
  halo.addColorStop(0.35, `${couleur}44`);
  halo.addColorStop(1, `${couleur}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  ctx.fillStyle = '#fffdf2';
  ctx.beginPath();
  const long = r * (1.7 + Math.sin(t / 300 + x) * 0.2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 === 0 ? long : r * 0.42;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.fill();
}

/** Petite constellation de l'album : `force` de 0 (jamais allumée) à 1. */
export function vignette(nom: NomNote, force: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 176;
  c.height = 216;
  c.className = 'vignette';
  const ctx = c.getContext('2d')!;
  const point = (p: Position): Point => ({ x: 26 + ((6 - p.corde) * 124) / 5, y: 16 + (p.case * 184) / 12 });
  const teinte = teinteDe(nom);
  if (force === 0) {
    // Jamais allumée : tout le ciel du manche, sans dévoiler la réponse.
    ctx.fillStyle = '#8fa0dc88';
    for (let i = 0; i < 78; i++) ctx.fillRect(25 + ((i % 6) * 124) / 5, 15 + (Math.floor(i / 6) * 184) / 12, 3, 3);
    return c;
  }
  ctx.globalAlpha = force;
  ctx.strokeStyle = teinte;
  ctx.lineCap = 'round';
  for (const lien of liens(nom)) tracerLien(ctx, lien, point(lien.de), point(lien.vers));
  for (const { x, y } of etoilesDe(nom).map(point)) etoile(ctx, x, y, 8, teinte);
  return c;
}

export class SceneCiel {
  private fond: HTMLCanvasElement | null = null;
  private readonly particules = new Particules();
  private readonly points = Array.from({ length: 110 }, ((r) => () => ({ x: r(), y: r(), k: r() }))(suite(9)));
  private allumees: { p: Position; t: number; son: number }[] = [];
  private liens: readonly Lien[] | null = null;
  private tLiens = 0;
  private concert = false;
  private filante = { t: 0, x: 0.2, y: 0.1 };
  octave: (FormeOctave & { de: Position }) | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly jeu: { nom: NomNote; centre: (p: Position) => { x: number; y: number } } | null = null,
  ) {}

  allumer(p: Position): void {
    this.allumees.push({ p, t: 0, son: Infinity });
    const c = this.jeu!.centre(p);
    this.particules.gerbe(c.x, c.y, 26, [teinteDe(this.jeu!.nom), '#ffffff'], 130, 30, 4);
  }
  /** Trace les liens entre les étoiles, tous à la fois. */
  relier(liens: readonly Lien[]): void {
    this.liens = liens;
    this.tLiens = 0;
  }
  /** Fait briller plus fort l'étoile qui sonne ; les autres baissent un peu. */
  sonner(p: Position): void {
    this.concert = true;
    for (const e of this.allumees) if (memePosition(e.p, p)) e.son = 0;
  }

  dessiner(t: number, dt: number): void {
    const { ctx, l, h } = preparer(this.canvas);
    if (!l || !h) return;
    if (!this.fond || this.fond.width !== Math.round(l) || this.fond.height !== Math.round(h)) this.fond = nuit(l, h);
    ctx.drawImage(this.fond, 0, 0, l, h);
    ctx.fillStyle = '#ffffff';
    for (const p of this.points) {
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t / 1100 + p.k * 30));
      const r = 0.5 + p.k * 1.1;
      ctx.beginPath();
      ctx.arc(p.x * l, p.y * h * 0.86, r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.etoileFilante(ctx, l, h, dt);
    if (!this.jeu) return;
    const { centre, nom } = this.jeu;
    const teinte = teinteDe(nom);

    if (this.octave) {
      const a = centre(this.octave.de);
      const b = centre(this.octave.vers);
      ctx.strokeStyle = teinte;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 7]);
      ctx.lineDashOffset = -t / 45;
      ctx.beginPath();
      // Le trait part vers la forme d'octave sans toucher l'étoile à trouver.
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, a.y);
      ctx.lineTo(b.x, a.y + (b.y - a.y) * 0.7);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    if (this.liens) {
      this.tLiens += dt;
      const k = Math.min(1, this.tLiens / TRACE_MS);
      ctx.strokeStyle = teinte;
      ctx.lineCap = 'round';
      for (const lien of this.liens) {
        const a = centre(lien.de);
        const b = centre(lien.vers);
        tracerLien(ctx, lien, a, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      }
    }
    for (const e of this.allumees) {
      e.t += dt;
      e.son += dt;
      const c = centre(e.p);
      const naissance = Math.min(1, e.t / 220);
      const r = 12 * naissance * (1 + Math.max(0, 1 - e.t / 500) * 0.9);
      const eclat = Math.max(0, 1 - e.son / ECLAT_MS);
      ctx.globalAlpha = this.concert ? 0.55 + 0.45 * Math.min(1, eclat * 2) : 1;
      // Deux passes : le halo de l'étoile qui sonne s'ajoute au sien.
      if (eclat > 0) etoile(ctx, c.x, c.y, r * (1 + eclat * 1.3), teinte, t);
      etoile(ctx, c.x, c.y, r * (1 + eclat * 0.8), teinte, t);
      ctx.globalAlpha = 1;
      if (e.t < 700) {
        ctx.strokeStyle = teinte;
        ctx.globalAlpha = 1 - e.t / 700;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 10 + e.t / 12, 0, 7);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    this.particules.dessiner(ctx, dt, true);
  }

  private etoileFilante(ctx: CanvasRenderingContext2D, l: number, h: number, dt: number): void {
    const f = this.filante;
    f.t += dt;
    if (f.t > 9000) Object.assign(f, { t: 0, x: Math.random() * 0.7, y: Math.random() * 0.35 });
    if (f.t > 700) return;
    const k = f.t / 700;
    const x = (f.x + k * 0.4) * l;
    const y = f.y * h + k * l * 0.2;
    const g = ctx.createLinearGradient(x, y, x - 70, y - 35);
    g.addColorStop(0, `rgba(255,255,255,${1 - k})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 70, y - 35);
    ctx.stroke();
  }
}

function nuit(l: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(l);
  c.height = Math.round(h);
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0a1036');
  g.addColorStop(0.5, '#1d2468');
  g.addColorStop(0.82, '#4b4596');
  g.addColorStop(1, '#a8709e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, l, h);
  // Voie lactée : nuées douces le long d'une diagonale.
  const r = suite(17);
  for (let i = 0; i < 46; i++) {
    const k = r();
    const x = k * l * 1.1 + (r() - 0.5) * l * 0.35;
    const y = h * 0.75 - k * h * 0.7 + (r() - 0.5) * h * 0.16;
    const rayon = 30 + r() * 80;
    const n = ctx.createRadialGradient(x, y, 0, x, y, rayon);
    const teinte = ['120,130,255', '220,140,230', '110,200,240'][i % 3]!;
    n.addColorStop(0, `rgba(${teinte},0.09)`);
    n.addColorStop(1, `rgba(${teinte},0)`);
    ctx.fillStyle = n;
    ctx.fillRect(x - rayon, y - rayon, rayon * 2, rayon * 2);
  }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 260; i++) {
    const k = r();
    ctx.globalAlpha = 0.15 + r() * 0.45;
    ctx.fillRect(k * l + (r() - 0.5) * l * 0.3, h * 0.75 - k * h * 0.7 + (r() - 0.5) * h * 0.2, 1, 1);
  }
  ctx.globalAlpha = 1;
  const crete = (base: number, ampli: number, couleur: string, graine: number) => {
    const s = suite(graine);
    const phase = s() * 6;
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= l + 6; x += 6)
      ctx.lineTo(
        x,
        h * base - Math.sin(x / 62 + phase) * ampli - Math.sin(x / 23 + phase * 2) * ampli * 0.35 - s() * 2,
      );
    ctx.lineTo(l + 6, h);
    ctx.fill();
  };
  crete(0.925, 12, '#3a3480', 4);
  crete(0.95, 10, '#242260', 5);
  crete(0.975, 7, '#121338', 6);
  // Observatoire.
  const x = l * 0.83;
  const y = h * 0.965;
  ctx.fillStyle = '#0c0d2a';
  ctx.fillRect(x - 17, y - 16, 34, 26);
  ctx.beginPath();
  ctx.arc(x, y - 16, 17, Math.PI, 0);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y - 24);
  ctx.rotate(-0.7);
  ctx.fillRect(0, -4, 27, 8);
  ctx.restore();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - 5, y - 8, 9, 12);
  return c;
}
