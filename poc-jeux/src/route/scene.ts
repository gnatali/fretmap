// Scène de la course : ciel, soleil, route en perspective, portes, voiture et manche holographique.
import { NOMS_FRANCAIS } from '../music/notation';
import { MARQUEURS, NUMEROS_CORDES, noteDePosition, type Position } from '../music/manche';
import { Particules, mouvementReduit, preparer, suite } from '../commun/ui';
import type { Course } from './regles';

export const VOIES = ['#27e8ff', '#ff4fd0', '#ffd23f'] as const;
interface Palette {
  ciel: readonly [string, string, string];
  soleil: readonly [string, string];
  sol: string;
  grille: string;
}
/** Une ambiance par secteur, en boucle. */
const PALETTES: readonly Palette[] = [
  { ciel: ['#14063a', '#5a1580', '#ff5b8a'], soleil: ['#ffe46b', '#ff4f8b'], sol: '#12052e', grille: '#d62bff' },
  { ciel: ['#031b3a', '#0b5c86', '#5ff0d0'], soleil: ['#ffffff', '#35d6c8'], sol: '#04142a', grille: '#1fd4e8' },
  { ciel: ['#2a0620', '#a11d3e', '#ffa83f'], soleil: ['#fff2a0', '#ff6a2b'], sol: '#210514', grille: '#ff5a3c' },
  { ciel: ['#0a0b38', '#3b2fa8', '#c08bff'], soleil: ['#ffe3ff', '#8f6bff'], sol: '#0a0828', grille: '#7f7bff' },
];
const HORIZON = 0.47;
/** Distance d'apparition des portes (1 : l'horizon) ; plus près, leurs noms se lisent plus tôt. */
const PORTE_LOIN = 0.45;
/** Hauteur de la voiture à l'écran (1 : bas). */
const VOITURE = 0.8;

export interface Hologramme {
  position: Position | null;
  /** Nom montré sur la note : après un choc, ou à la découverte. */
  nom: boolean;
  couleur: string;
}

export class SceneCourse {
  private x = 0;
  private defile = 0;
  private vitesse = 1;
  private z = 1;
  private secousse = 0;
  private eclair = 0;
  private readonly particules = new Particules();
  private readonly etoiles = Array.from(
    { length: 70 },
    (
      (r) => () =>
        [r(), r(), r()] as const
    )(suite(3)),
  );
  private readonly monts = Array.from({ length: 15 }, suite(12));
  private fenetre = 0;
  holo: Hologramme = { position: null, nom: false, couleur: '#ffffff' };
  /** Vitrine : sans le manche (écran de départ, affiche de l'accueil). */
  vitrine = false;
  textes: { texte: string; t: number; couleur: string }[] = [];

  constructor(private readonly canvas: HTMLCanvasElement) {}

  reussite(texte: string, couleur: string): void {
    this.eclair = 260;
    this.textes.push({ texte, t: 0, couleur });
    const { x, y, l } = this.voiture();
    this.particules.gerbe(x, y - l * 0.2, 26, [couleur, '#ffffff'], 260, 0, 5);
  }
  choc(): void {
    this.secousse = 500;
    const { x, y, l } = this.voiture();
    this.particules.gerbe(x, y - l * 0.3, 40, ['#ff3b5c', '#ffb03a', '#ffffff'], 330, 500, 6);
  }

  private voiture() {
    const l = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    return { x: l / 2 + this.x * l * 0.3, y: h * VOITURE, l: l * 0.27 };
  }

  dessiner(jeu: Course, t: number, dt: number): void {
    const { ctx, l, h } = preparer(this.canvas);
    if (!l || !h) return;
    const pal = PALETTES[(jeu.secteur - 1) % PALETTES.length]!;
    const hy = h * HORIZON;
    const porte = jeu.porte;
    const turbo = porte !== null && porte.choix !== null;
    const cible = turbo ? 3.2 : 0.8 + Math.min(1.2, jeu.secteur * 0.07) + jeu.multiplicateur * 0.12;
    this.vitesse += (cible - this.vitesse) * Math.min(1, dt / 160);
    this.defile += (dt / 1000) * this.vitesse;
    const avant = this.x;
    this.x += (jeu.voie - 1 - this.x) * Math.min(1, dt / 75);
    const inclinaison = (this.x - avant) * 2.4;
    this.secousse = Math.max(0, this.secousse - dt);
    this.eclair = Math.max(0, this.eclair - dt);

    ctx.save();
    if (this.secousse > 0 && !mouvementReduit()) {
      const d = (this.secousse / 500) * 9;
      ctx.translate(Math.sin(t * 0.9) * d, Math.cos(t * 1.3) * d);
    }
    this.ciel(ctx, l, h, hy, pal, t);
    this.sol(ctx, l, h, hy, pal);

    if (porte) {
      const reste = Math.max(0, porte.passageMs - t);
      const vise = Math.min(1, reste / porte.dureeMs);
      // Sous turbo, la porte fonce depuis l'endroit où elle était, sans saut.
      this.z = turbo ? Math.max(0, this.z - (this.z * dt) / Math.max(dt, reste)) : vise;
      this.portes(ctx, l, h, hy, jeu, t);
    } else this.z = 1;

    this.dessinerVoiture(ctx, inclinaison, turbo || jeu.multiplicateur >= 3, jeu.multiplicateur, t);
    this.particules.dessiner(ctx, dt, true);
    ctx.restore();

    if (this.eclair > 0) {
      ctx.fillStyle = `rgba(255,255,255,${(this.eclair / 260) * 0.16})`;
      ctx.fillRect(0, 0, l, h);
    }
    if (this.secousse > 0) {
      ctx.fillStyle = `rgba(255,30,80,${(this.secousse / 500) * 0.3})`;
      ctx.fillRect(0, 0, l, h);
    }
    if (!this.vitrine) this.manche(ctx, l, h, t);
    this.textes = this.textes.filter((x) => (x.t += dt) < 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const x of this.textes) {
      ctx.globalAlpha = Math.min(1, (800 - x.t) / 300);
      ctx.fillStyle = x.couleur;
      ctx.font = '28px Audiowide, sans-serif';
      ctx.fillText(x.texte, l / 2, h * 0.63 - x.t * 0.05);
    }
    ctx.globalAlpha = 1;
  }

  private ciel(ctx: CanvasRenderingContext2D, l: number, h: number, hy: number, pal: Palette, t: number): void {
    const g = ctx.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, pal.ciel[0]);
    g.addColorStop(0.55, pal.ciel[1]);
    g.addColorStop(1, pal.ciel[2]);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, l + 40, hy + 21);
    for (const [x, y, k] of this.etoiles) {
      ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t / 900 + k * 9));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x * l, y * hy * 0.7, 1 + k, 1 + k);
    }
    ctx.globalAlpha = 1;
    const r = Math.min(l * 0.33, h * 0.17);
    const sy = hy - r * 0.38;
    const s = ctx.createLinearGradient(0, sy - r, 0, sy + r);
    s.addColorStop(0, pal.soleil[0]);
    s.addColorStop(0.75, pal.soleil[1]);
    const lueur = ctx.createRadialGradient(l / 2, sy, r * 0.7, l / 2, sy, r * 2);
    lueur.addColorStop(0, `${pal.soleil[1]}77`);
    lueur.addColorStop(1, `${pal.soleil[1]}00`);
    ctx.fillStyle = lueur;
    ctx.fillRect(0, sy - r * 2, l, r * 3);
    ctx.save();
    ctx.beginPath();
    // Le soleil est fait de tranches : pas de bandes peintes par-dessus le dégradé du ciel.
    for (let i = 0, y = sy - r; i < 12; i++) {
      const plein = i === 0 ? r * 0.95 : r * 0.15;
      ctx.rect(l / 2 - r, y, r * 2, plein);
      y += plein + 1.5 + i * 0.9;
    }
    ctx.clip();
    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.arc(l / 2, sy, r, 0, 7);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-20, hy + 1);
    this.monts.forEach((m, i) => {
      const x = (i / (this.monts.length - 1)) * (l + 40) - 20;
      const bord = Math.abs(i - 7) / 7;
      ctx.lineTo(x, hy - 6 - (m * 0.6 + 0.4) * h * 0.1 * bord ** 0.8);
    });
    ctx.lineTo(l + 20, hy + 1);
    ctx.fillStyle = pal.sol;
    ctx.fill();
    ctx.strokeStyle = pal.grille;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private sol(ctx: CanvasRenderingContext2D, l: number, h: number, hy: number, pal: Palette): void {
    ctx.fillStyle = pal.sol;
    ctx.fillRect(-20, hy, l + 40, h - hy + 20);
    ctx.strokeStyle = pal.grille;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let i = -16; i <= 16; i++) {
      ctx.moveTo(l / 2 + i * 6, hy);
      ctx.lineTo(l / 2 + i * l * 0.42, h + 20);
    }
    for (let i = 0; i < 16; i++) {
      const f = profondeur((i + 1 - ((this.defile * 1.6) % 1)) / 16);
      const y = hy + (h - hy) * f;
      ctx.moveTo(-20, y);
      ctx.lineTo(l + 20, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    const bas = h + 20;
    const bord = (f: number, k: number) => l / 2 + k * (l * 0.012 + l * 0.52 * f);
    const fBas = (bas - hy) / (h - hy);
    const route = ctx.createLinearGradient(0, hy, 0, h);
    route.addColorStop(0, '#2c1450');
    route.addColorStop(1, '#0c0620');
    ctx.fillStyle = route;
    ctx.beginPath();
    ctx.moveTo(bord(0, -1), hy);
    ctx.lineTo(bord(0, 1), hy);
    ctx.lineTo(bord(fBas, 1), bas);
    ctx.lineTo(bord(fBas, -1), bas);
    ctx.fill();
    for (const [k, c, e] of [
      [-1, VOIES[0], 5],
      [1, VOIES[1], 5],
    ] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(bord(0, k), hy);
      ctx.lineTo(bord(fBas, k), bas);
      ctx.lineTo(bord(fBas, k) + k * e, bas);
      ctx.fill();
    }
    // Pointillés entre les voies, qui défilent.
    ctx.fillStyle = '#ffffffc0';
    for (let i = 0; i < 14; i++) {
      const u = (i + 1 - ((this.defile * 1.6) % 1)) / 14;
      const f1 = profondeur(u);
      const f2 = profondeur(Math.max(0, u - 0.022));
      for (const k of [-1 / 3, 1 / 3]) {
        ctx.beginPath();
        const y1 = hy + (h - hy) * f1;
        const y2 = hy + (h - hy) * f2;
        ctx.moveTo(bord(f1, k) - 2.5 * f1, y1);
        ctx.lineTo(bord(f1, k) + 2.5 * f1, y1);
        ctx.lineTo(bord(f2, k) + 2.5 * f2, y2);
        ctx.lineTo(bord(f2, k) - 2.5 * f2, y2);
        ctx.fill();
      }
    }
    // Bornes lumineuses au bord de la route.
    for (let i = 0; i < 6; i++) {
      const f = profondeur((i + 1 - ((this.defile * 0.7) % 1)) / 6);
      const y = hy + (h - hy) * f;
      for (const k of [-1, 1]) {
        const x = bord(f, k * 1.22);
        const haut = 110 * f;
        ctx.fillStyle = '#0c0620';
        ctx.fillRect(x - 3 * f, y - haut, 6 * f, haut);
        ctx.fillStyle = k < 0 ? VOIES[0] : VOIES[1];
        ctx.fillRect(x - 5 * f, y - haut, 10 * f, haut * 0.32);
      }
    }
  }

  private portes(ctx: CanvasRenderingContext2D, l: number, h: number, hy: number, jeu: Course, t: number): void {
    const porte = jeu.porte!;
    // La porte passe exactement à la hauteur de la voiture quand z = 0.
    const f = Math.min(1.2, profondeur(this.z * PORTE_LOIN) * VOITURE_F);
    const y = hy + (h - hy) * f;
    const demi = l * 0.012 + l * 0.52 * f;
    const larg = (demi * 2) / 3;
    const haut = larg * 0.92;
    porte.noms.forEach((nom, i) => {
      const x = l / 2 + (i - 1) * larg;
      const choisie = porte.choix === i;
      const montree = porte.decouverte && i === porte.bonne;
      ctx.globalAlpha = porte.choix !== null && !choisie ? 0.3 : 1;
      const c = VOIES[i]!;
      const e = Math.max(1, larg * 0.05);
      const g = ctx.createLinearGradient(0, y - haut, 0, y);
      g.addColorStop(0, `${c}${choisie || montree ? 'aa' : '55'}`);
      g.addColorStop(1, `${c}08`);
      ctx.fillStyle = g;
      ctx.fillRect(x - larg * 0.44, y - haut, larg * 0.88, haut);
      ctx.strokeStyle = c;
      ctx.lineWidth = e * (montree ? 1.4 + Math.sin(t / 110) * 0.5 : 1);
      ctx.strokeRect(x - larg * 0.44, y - haut, larg * 0.88, haut);
      ctx.strokeStyle = '#ffffffcc';
      ctx.lineWidth = e * 0.3;
      ctx.strokeRect(x - larg * 0.44, y - haut, larg * 0.88, haut);
      if (larg > 26) {
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `${larg * 0.27}px Audiowide, sans-serif`;
        ctx.fillText(NOMS_FRANCAIS[nom], x, y - haut * 0.55);
      }
      ctx.globalAlpha = 1;
    });
  }

  private dessinerVoiture(ctx: CanvasRenderingContext2D, penche: number, flamme: boolean, multi: number, t: number) {
    const { x, y, l } = this.voiture();
    ctx.save();
    ctx.translate(x, y + Math.sin(t / 70) * 0.8);
    const u = l / 100;
    ctx.scale(u, u);
    ctx.fillStyle = '#00000088';
    ctx.beginPath();
    ctx.ellipse(0, 3, 56, 9, 0, 0, 7);
    ctx.fill();
    const c = multi >= 4 ? '#ffd23f' : multi >= 2 ? '#ff4fd0' : '#27e8ff';
    const sous = ctx.createRadialGradient(0, 2, 4, 0, 2, 70);
    sous.addColorStop(0, `${c}cc`);
    sous.addColorStop(1, `${c}00`);
    ctx.fillStyle = sous;
    ctx.save();
    ctx.scale(1, 0.24);
    ctx.fillRect(-75, -70, 150, 150);
    ctx.restore();
    if (flamme) {
      for (const k of [-22, 22]) {
        const long = 24 + Math.random() * 16;
        const g = ctx.createLinearGradient(0, -8, 0, long);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.3, c);
        g.addColorStop(1, `${c}00`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(k - 7, -8);
        ctx.lineTo(k + 7, -8);
        ctx.lineTo(k, long);
        ctx.fill();
      }
    }
    ctx.rotate(Math.max(-0.16, Math.min(0.16, penche)));
    const forme = (pts: readonly number[], couleur: string | CanvasGradient) => {
      ctx.fillStyle = couleur;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i]!, pts[i + 1]!);
      ctx.fill();
    };
    // Pneus, caisse, vitre, aileron, feux.
    forme([-50, -16, -33, -16, -33, 4, -48, 4], '#0a0716');
    forme([50, -16, 33, -16, 33, 4, 48, 4], '#0a0716');
    const toit = ctx.createLinearGradient(0, -58, 0, -34);
    toit.addColorStop(0, '#ff9ad8');
    toit.addColorStop(1, '#c2268f');
    forme([-25, -57, 25, -57, 37, -36, -37, -36], toit);
    const vitre = ctx.createLinearGradient(-20, -54, 20, -36);
    vitre.addColorStop(0, '#27e8ff');
    vitre.addColorStop(0.5, '#1a2a6b');
    vitre.addColorStop(1, '#120a36');
    forme([-21, -53, 21, -53, 30, -38, -30, -38], vitre);
    for (let i = 0; i < 4; i++)
      forme([-26 + i, -50 + i * 4, 26 - i, -50 + i * 4, 27 - i, -48.5 + i * 4, -27 + i, -48.5 + i * 4], '#120a3688');
    const caisse = ctx.createLinearGradient(0, -38, 0, -4);
    caisse.addColorStop(0, '#ff6fc4');
    caisse.addColorStop(0.4, '#d62b96');
    caisse.addColorStop(1, '#5a1160');
    forme([-46, -36, 46, -36, 52, -24, 49, -6, -49, -6, -52, -24], caisse);
    forme([-46, -36, 46, -36, 47, -33.5, -47, -33.5], '#ffc2ec');
    forme([-46, -27, 46, -27, 44, -15, -44, -15], '#1a0a2e');
    ctx.fillStyle = '#ff2448';
    ctx.fillRect(-43, -25, 30, 7);
    ctx.fillRect(13, -25, 30, 7);
    ctx.fillStyle = '#ffd0d8';
    ctx.fillRect(-43, -23, 30, 1.6);
    ctx.fillRect(13, -23, 30, 1.6);
    ctx.fillStyle = '#f5f0ff';
    ctx.fillRect(-10, -25, 20, 8);
    ctx.fillStyle = '#1a0a2e';
    ctx.font = '6px Audiowide, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MI LA', 0, -20.6);
    forme([-54, -45, 54, -45, 52, -39.5, -52, -39.5], '#8f1f7a');
    forme([-54, -45, 54, -45, 53.5, -43.4, -53.5, -43.4], '#ffc2ec');
    forme([-36, -40, -31, -40, -31, -34, -36, -34], '#5a1160');
    forme([36, -40, 31, -40, 31, -34, 36, -34], '#5a1160');
    for (const k of [-22, 22]) {
      ctx.fillStyle = '#c9c4e0';
      ctx.beginPath();
      ctx.arc(k, -8, 4.5, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#120a1e';
      ctx.beginPath();
      ctx.arc(k, -8, 2.8, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Manche vertical de cinq cases autour de la note : corde 6 à gauche, comme dans l'application. */
  private manche(ctx: CanvasRenderingContext2D, l: number, h: number, t: number): void {
    const { position, nom, couleur } = this.holo;
    if (position && (position.case < this.fenetre || position.case > this.fenetre + 4))
      this.fenetre = position.case <= 4 ? 0 : position.case <= 8 ? 4 : 8;
    const larg = Math.min(l * 0.62, 280);
    const haut = Math.min(h * 0.3, 260);
    const x0 = (l - larg) / 2;
    const y0 = 66;
    ctx.fillStyle = 'rgba(10,5,40,0.82)';
    ctx.strokeStyle = '#27e8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x0 - 24, y0, larg + 36, haut + 14, 14);
    ctx.fill();
    ctx.stroke();
    const pas = larg / 6;
    const xDe = (corde: number) => x0 + 8 + (6 - corde) * pas + pas / 2 - 4;
    const yTete = y0 + 15;
    const y1 = y0 + 28;
    const rang = (haut - 22) / 5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '14px Lexend, sans-serif';
    for (const corde of NUMEROS_CORDES) {
      const visee = position?.corde === corde;
      ctx.fillStyle = visee ? '#ffffff' : '#b7b0e6';
      ctx.fillText(String(corde), xDe(corde), yTete);
      ctx.strokeStyle = visee ? '#ffffff' : '#8f86d0';
      ctx.lineWidth = 0.8 + corde * 0.35;
      ctx.beginPath();
      ctx.moveTo(xDe(corde), y1);
      ctx.lineTo(xDe(corde), y1 + rang * 5);
      ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      const k = this.fenetre + i;
      const y = y1 + i * rang;
      const sillet = k === 1;
      ctx.strokeStyle = sillet ? '#ffffff' : '#5e55a8';
      ctx.lineWidth = sillet ? 5 : 2;
      if (i > 0 || k > 0) {
        ctx.beginPath();
        ctx.moveTo(xDe(6) - 8, y);
        ctx.lineTo(xDe(1) + 8, y);
        ctx.stroke();
      }
      if (i === 5) break;
      ctx.fillStyle = MARQUEURS.includes(k) ? '#ffd23f' : '#b7b0e6';
      ctx.fillText(String(k), x0 - 8, y + rang / 2);
    }
    if (!position) return;
    const x = xDe(position.corde);
    const y = y1 + (position.case - this.fenetre + 0.5) * rang;
    const bat = 1 + Math.sin(t / 140) * 0.09;
    const lueur = ctx.createRadialGradient(x, y, 2, x, y, 34);
    lueur.addColorStop(0, couleur);
    lueur.addColorStop(1, `${couleur}00`);
    ctx.fillStyle = lueur;
    ctx.fillRect(x - 34, y - 34, 68, 68);
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.arc(x, y, (nom ? 19 : 12) * bat, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#12052e';
    if (nom) {
      ctx.font = '700 14px Lexend, sans-serif';
      ctx.fillText(NOMS_FRANCAIS[noteDePosition(position).nom], x, y + 1);
    }
  }
}

/** Facteur d'échelle d'un objet : 1 tout près (z = 0), presque 0 à l'horizon (z = 1). */
function profondeur(z: number): number {
  const loin = 1 / 10;
  return (1 / (1 + Math.max(0, z) * 9) - loin) / (1 - loin);
}
const VOITURE_F = (VOITURE - HORIZON) / (1 - HORIZON);
