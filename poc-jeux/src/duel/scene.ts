// Scène du duel : décor, guitariste, monstre, sorts et dégâts. Dessinée dans une petite image agrandie sans lissage.
import { Particules, mouvementReduit, preparer, suite } from '../commun/ui';
import { AIR, SOL, dessinerDecor } from './decor';
import type { Combat } from './regles';
import { dessinerHeros, dessinerMonstre } from './sprites';

/** Taille d'un pixel du dessin, en pixels de l'écran. */
const PIXEL = 3;
const VOL_MS = 260;

interface Sort {
  t: number;
  critique: boolean;
  degats: number;
  dernier: boolean;
}

export class SceneDuel {
  private decor: HTMLCanvasElement | null = null;
  private readonly petit = document.createElement('canvas');
  private readonly heros = [dessinerHeros(0), dessinerHeros(1)] as const;
  private readonly monstre: HTMLCanvasElement;
  private readonly blanc: HTMLCanvasElement;
  private readonly particules = new Particules();
  private readonly air = Array.from({ length: 22 }, suite(5)).map((v, i) => ({ x: v, y: (i * 0.37) % 1 }));
  private sorts: Sort[] = [];
  private textes: { texte: string; x: number; y: number; t: number; couleur: string; taille: number }[] = [];
  private gratte = 0;
  private touche = 0;
  private attaque = 0;
  private blesse = 0;
  private mort = 0;
  private entree = 600;
  private secousse = 0;
  solo = false;
  ko = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly combat: Combat,
  ) {
    this.monstre = teinter(dessinerMonstre(combat.monstre), combat.teinte);
    this.blanc = silhouette(this.monstre);
  }

  sort(degats: number, critique: boolean, dernier: boolean): void {
    this.gratte = 220;
    this.sorts.push({ t: 0, critique, degats, dernier });
  }
  frapper(): void {
    this.attaque = 520;
  }

  dessiner(tMs: number, dt: number): void {
    const { ctx, l, h } = preparer(this.canvas);
    if (l === 0 || h === 0) return;
    const w = Math.ceil(l / PIXEL);
    const haut = Math.ceil(h / PIXEL);
    const { petit } = this;
    if (petit.width !== w || petit.height !== haut || !this.decor) {
      petit.width = w;
      petit.height = haut;
      this.decor = dessinerDecor(this.combat.monde, w, haut);
    }
    const p = petit.getContext('2d')!;
    const sol = Math.round(haut * SOL) + 6;
    p.drawImage(this.decor, 0, 0);
    const air = AIR[this.combat.monde]!;
    p.fillStyle = air.couleur;
    for (const a of this.air) {
      const x = (((a.x * w + (tMs / 1000) * air.vx * (0.5 + a.y)) % w) + w) % w;
      const y = (((a.y * haut + (tMs / 1000) * air.vy * (0.5 + a.x)) % haut) + haut) % haut;
      p.fillRect(Math.round(x), Math.round(y), 1, 1);
    }

    for (const cle of ['gratte', 'touche', 'attaque', 'blesse', 'secousse', 'entree'] as const)
      this[cle] = Math.max(0, this[cle] - dt);
    if (this.mort > 0) this.mort += dt;

    // Guitariste.
    const hx = Math.round(w * 0.04) - Math.round(this.entree / 12);
    const respire = Math.round(Math.sin(tMs / 330) * 0.6);
    const heros = this.heros[this.gratte > 0 ? 1 : 0];
    ombre(p, hx + 21, sol, 14);
    if (this.solo) halo(p, hx + 21, sol - 22, 24, tMs);
    if (!(this.blesse > 0 && Math.floor(this.blesse / 70) % 2)) {
      if (this.ko) {
        p.save();
        p.translate(hx + 4, sol + 2);
        p.rotate(-Math.PI / 2);
        p.drawImage(heros, 0, 0);
        p.restore();
      } else p.drawImage(heros, hx - (this.blesse > 0 ? 3 : 0), sol - 45 + respire);
    }

    // Monstre : il flotte, recule quand il est touché, bondit quand il attaque.
    const m = this.monstre;
    const vole = this.combat.monstre === 'sourdine' || this.combat.monstre === 'larsen' ? 9 : 0;
    const bond = Math.sin((this.attaque / 520) * Math.PI);
    const repos = Math.round(w * 0.74 - m.width / 2 + (this.combat.boss ? -3 : 0));
    const mx = repos + Math.round(this.entree / 9) - Math.round(bond * (w * 0.32)) + (this.touche > 0 ? 3 : 0);
    const danse = Math.round(Math.sin(tMs / (this.combat.monstre === 'metronome' ? 190 : 260)) * (vole ? 3 : 1.4));
    if (this.mort < 700) {
      ombre(p, mx + m.width / 2, sol, m.width * 0.34);
      p.globalAlpha = this.mort > 0 ? 1 - this.mort / 700 : 1;
      const y = sol - m.height - vole + danse - Math.round(bond * 8) + Math.round(this.mort / 40);
      p.drawImage(this.touche > 90 || (this.mort > 0 && Math.floor(this.mort / 80) % 2) ? this.blanc : m, mx, y);
      p.globalAlpha = 1;
    }

    // Sorts : une note de musique qui file vers le monstre.
    const cx = repos + m.width / 2;
    const cy = sol - m.height / 2 - vole;
    const depart = { x: hx + 42, y: sol - 29 };
    for (const s of this.sorts) {
      s.t += dt;
      const k = Math.min(1, s.t / VOL_MS);
      const x = depart.x + (cx - depart.x) * k;
      const y = depart.y + (cy - depart.y) * k - Math.sin(k * Math.PI) * 10;
      const c = s.critique ? '#ffe27a' : '#7df0ff';
      for (let i = 0; i < 6; i++) {
        p.globalAlpha = 1 - i / 6;
        p.fillStyle = i % 2 ? '#ffffff' : c;
        p.fillRect(Math.round(x - i * 4), Math.round(y + Math.sin(k * 9 + i) * 3), 3, 3);
      }
      p.globalAlpha = 1;
      p.fillStyle = c;
      p.fillRect(Math.round(x), Math.round(y - 9), 2, 10);
      p.fillRect(Math.round(x) + 2, Math.round(y - 9), 4, 2);
      p.fillRect(Math.round(x) - 4, Math.round(y - 1), 6, 5);
      if (k >= 1) {
        this.touche = 200;
        this.secousse = Math.max(this.secousse, s.degats > 2 ? 260 : 120);
        this.particules.gerbe(cx, cy, 14 + s.degats * 7, [c, '#ffffff', '#ff7a5c'], 60 + s.degats * 14, 90, 3);
        this.textes.push({
          texte: `−${s.degats}`,
          x: cx * PIXEL,
          y: (cy - m.height * 0.3) * PIXEL,
          t: 0,
          couleur: s.critique ? '#ffe27a' : '#ffffff',
          taille: 30 + s.degats * 5,
        });
        if (s.dernier) this.mort = 1;
      }
    }
    this.sorts = this.sorts.filter((s) => s.t < VOL_MS);
    if (this.attaque > 0 && this.attaque - dt <= 260 && this.attaque > 260) this.encaisser(hx + 22, sol - 22);
    if (this.mort > 0 && this.mort < 600 && Math.random() < 0.4)
      this.particules.gerbe(cx + (Math.random() - 0.5) * m.width, cy, 5, ['#ffe27a', '#ffffff', '#ff5fa2'], 50, 60, 3);
    this.particules.dessiner(p, dt);

    ctx.imageSmoothingEnabled = false;
    const d = this.secousse > 0 && !mouvementReduit() ? (this.secousse / 260) * 5 : 0;
    ctx.drawImage(petit, Math.sin(tMs) * d, Math.cos(tMs * 1.7) * d, w * PIXEL, haut * PIXEL);

    this.textes = this.textes.filter((x) => (x.t += dt) < 900);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const x of this.textes) {
      ctx.globalAlpha = Math.min(1, (900 - x.t) / 300);
      ctx.font = `700 ${x.taille}px Lexend, sans-serif`;
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#170f1e';
      ctx.fillStyle = x.couleur;
      const y = Math.max(x.taille, x.y - Math.sqrt(x.t) * 1.4);
      ctx.strokeText(x.texte, x.x, y);
      ctx.fillText(x.texte, x.x, y);
    }
    ctx.globalAlpha = 1;
  }

  private encaisser(x: number, y: number): void {
    this.blesse = 620;
    this.secousse = 260;
    this.particules.gerbe(x, y, 24, ['#ff3b5c', '#ffffff', '#ffb03a'], 90, 120, 3);
  }
}

function ombre(p: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  p.fillStyle = '#00000048';
  p.beginPath();
  p.ellipse(x, y - 1, r, 3, 0, 0, 7);
  p.fill();
}
function halo(p: CanvasRenderingContext2D, x: number, y: number, r: number, t: number): void {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + t / 400;
    const d = r + Math.sin(t / 90 + i * 2) * 4;
    p.fillStyle = i % 2 ? '#ffe27a' : '#ff7a3a';
    p.fillRect(Math.round(x + Math.cos(a) * d * 0.8), Math.round(y + Math.sin(a) * d), 2, 3);
  }
}
/** Change la teinte d'un personnage (variantes des mondes 2 et 3) ; sans effet si le navigateur n'a pas `filter`. */
export function teinter(source: HTMLCanvasElement, degres: number): HTMLCanvasElement {
  if (!degres) return source;
  const c = document.createElement('canvas');
  c.width = source.width;
  c.height = source.height;
  const ctx = c.getContext('2d')!;
  ctx.filter = `hue-rotate(${degres}deg)`;
  ctx.drawImage(source, 0, 0);
  return c;
}
function silhouette(source: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = source.width;
  c.height = source.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}
