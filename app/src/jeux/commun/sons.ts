// Sons des jeux, fabriqués par le navigateur (aucun fichier) : corde pincée (Karplus-Strong), à la hauteur de la note
// touchée, et bruitages. L'AudioContext naît dans le premier geste du joueur.
import { midiVersFrequence } from '../../music/notes';

export type Timbre = 'guitare' | 'neon' | 'cloche';

export class Sons {
  actif = true;
  private ctx: AudioContext | null = null;
  private sortie: GainNode | null = null;
  private readonly cordes = new Map<number, AudioBuffer>();

  /** À appeler dans un geste (clic, toucher). */
  reveiller(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      this.ctx = new AudioContext();
      this.sortie = this.ctx.createGain();
      this.sortie.gain.value = 0.5;
      const compresseur = this.ctx.createDynamicsCompressor();
      this.sortie.connect(compresseur).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }
  /** Libère l'audio en quittant les jeux : le micro du mode 2 et l'accordeur ont leur propre contexte. */
  fermer(): void {
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.sortie = null;
  }

  note(midi: number, timbre: Timbre = 'guitare', volume = 0.9, retardS = 0): void {
    const { ctx, sortie } = this;
    if (!this.actif || !ctx || !sortie) return;
    const quand = ctx.currentTime + retardS;
    if (timbre === 'guitare') {
      const source = ctx.createBufferSource();
      source.buffer = this.corde(ctx, midi);
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(sortie);
      source.start(quand);
      return;
    }
    const f = midiVersFrequence(midi);
    const partiels = timbre === 'neon' ? [1, 1.005, 2] : [1, 2.76, 5.4];
    partiels.forEach((k, i) => {
      const duree = (timbre === 'neon' ? 0.45 : 1.8) / (i + 1);
      this.onde(timbre === 'neon' ? 'sawtooth' : 'sine', f * k, f * k, duree, (volume * 0.3) / (i + 1), quand);
    });
  }

  /** Accord égrené (victoire). */
  accord(midis: readonly number[], timbre: Timbre = 'guitare'): void {
    midis.forEach((m, i) => this.note(m, timbre, 0.7, i * 0.09));
  }

  erreur(): void {
    this.effet('square', 160, 70, 0.22, 0.16);
  }
  sort(critique: boolean): void {
    this.effet('triangle', critique ? 500 : 340, critique ? 1500 : 800, 0.16, 0.14);
    this.bruit(0.18, critique ? 0.35 : 0.2, 1800);
  }
  coup(): void {
    this.effet('sine', 130, 38, 0.4, 0.8);
    this.bruit(0.25, 0.4, 500);
  }
  turbo(): void {
    this.effet('sawtooth', 120, 520, 0.4, 0.08);
  }
  clic(): void {
    this.effet('triangle', 660, 880, 0.06, 0.15);
  }
  grosseCaisse(): void {
    this.effet('sine', 110, 42, 0.2, 0.42);
  }
  charley(): void {
    this.bruit(0.04, 0.07, 7000);
  }
  basse(midi: number): void {
    const f = midiVersFrequence(midi);
    if (this.ctx) this.effet('triangle', f, f, 0.24, 0.3);
  }

  private effet(type: OscillatorType, de: number, a: number, duree: number, volume: number): void {
    if (this.actif && this.ctx) this.onde(type, de, a, duree, volume, this.ctx.currentTime);
  }

  private onde(type: OscillatorType, de: number, a: number, duree: number, volume: number, quand: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(de, quand);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, a), quand + duree);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, quand);
    gain.gain.exponentialRampToValueAtTime(0.0008, quand + duree);
    osc.connect(gain).connect(this.sortie!);
    osc.start(quand);
    osc.stop(quand + duree);
  }

  private bruit(duree: number, volume: number, frequence: number): void {
    const { ctx, sortie } = this;
    if (!this.actif || !ctx || !sortie) return;
    const tampon = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duree), ctx.sampleRate);
    const d = tampon.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const source = ctx.createBufferSource();
    source.buffer = tampon;
    const filtre = ctx.createBiquadFilter();
    filtre.type = frequence > 4000 ? 'highpass' : 'lowpass';
    filtre.frequency.value = frequence;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filtre).connect(gain).connect(sortie);
    source.start();
  }

  private corde(ctx: AudioContext, midi: number): AudioBuffer {
    const connu = this.cordes.get(midi);
    if (connu) return connu;
    const taux = ctx.sampleRate;
    const tampon = ctx.createBuffer(1, Math.floor(taux * 1.6), taux);
    const d = tampon.getChannelData(0);
    // La boucle retarde d'une demi-période d'échantillon de plus (moyenne de deux valeurs) ; lecture interpolée.
    const periode = taux / midiVersFrequence(midi) - 0.5;
    const entier = Math.floor(periode);
    const part = periode - entier;
    let precedent = 0;
    for (let i = 0; i < d.length; i++) {
      if (i <= entier + 1) {
        const bruit = Math.random() * 2 - 1;
        precedent = d[i] = 0.5 * bruit + 0.5 * precedent;
      } else {
        const lu = (k: number) => (1 - part) * d[k - entier]! + part * d[k - entier - 1]!;
        d[i] = 0.998 * 0.5 * (lu(i) + (i - entier - 2 >= 0 ? lu(i - 1) : lu(i)));
      }
    }
    for (let i = 0; i < 2000; i++) d[d.length - 1 - i]! *= i / 2000;
    this.cordes.set(midi, tampon);
    return tampon;
  }
}
