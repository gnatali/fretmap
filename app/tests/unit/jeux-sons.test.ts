import { describe, expect, it } from 'vitest';
import { Sons } from '../../src/jeux/commun/sons';
import { midiVersFrequence } from '../../src/music/notes';

const TAUX = 48_000;
/** Contexte audio minimal : il ne sert ici qu'à créer le tampon de la corde. */
const contexte = {
  sampleRate: TAUX,
  createBuffer: (_c: number, n: number) => {
    const donnees = new Float32Array(n);
    return { getChannelData: () => donnees };
  },
};
/** Fréquence par autocorrélation près de la valeur attendue, avec interpolation parabolique. */
function mesurer(d: Float32Array, attendue: number): number {
  const debut = 12_000;
  const score = (k: number) => {
    let s = 0;
    for (let i = debut; i < debut + 12_000; i++) s += d[i]! * d[i + k]!;
    return s;
  };
  // Plusieurs périodes d'un coup, pour une mesure plus fine.
  const periodes = 8;
  const centre = Math.round((periodes * TAUX) / attendue);
  const demi = Math.floor(centre / periodes / 3);
  let meilleur = centre;
  for (let k = centre - demi; k <= centre + demi; k++) if (score(k) > score(meilleur)) meilleur = k;
  const [a, b, c] = [score(meilleur - 1), score(meilleur), score(meilleur + 1)];
  return (periodes * TAUX) / (meilleur + (a - c) / (2 * (a - 2 * b + c)));
}

describe('corde pincée', () => {
  it.each([40, 45, 52, 59, 64, 76])('joue juste la note MIDI %i, à 8 cents près', (midi) => {
    const sons = new Sons() as unknown as { corde(c: typeof contexte, m: number): { getChannelData(): Float32Array } };
    const attendue = midiVersFrequence(midi);
    const cents = 1200 * Math.log2(mesurer(sons.corde(contexte, midi).getChannelData(), attendue) / attendue);
    expect(Math.abs(cents)).toBeLessThan(8);
  });
});
