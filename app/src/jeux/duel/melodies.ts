// Mélodies des boss : chaque boss joue un air connu, libre de droits, que le joueur lui reprend phrase par phrase dans
// les zones déjà apprises. Airs contrôlés sur partition : Ode à la joie et Grieg (Wikipédia), 5e symphonie (Mutopia).
import { NUMEROS_CORDES, noteDePosition, type Position } from '../../music/manche';

/** Note d'une partition : hauteur (MIDI) et durée en temps. */
export interface NotePartition {
  midi: number;
  temps: number;
}
const DEGRES: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Lit « E4 F#4:1.5 » : notes anglo-saxonnes, octave, durée en temps (`defaut` si elle manque). */
export function lirePartition(texte: string, defaut = 1): NotePartition[] {
  return texte.split(/\s+/).map((note) => {
    const lu = /^([A-G])(#?)(\d)(?::([\d.]+))?$/.exec(note);
    if (!lu) throw new Error(`Note illisible : ${note}`);
    const [, nom, diese, octave, temps] = lu;
    return {
      midi: 12 * (Number(octave) + 1) + DEGRES[nom!]! + (diese ? 1 : 0),
      temps: temps ? Number(temps) : defaut,
    };
  });
}

const ODE_1 = lirePartition('E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2');
const ODE_2 = lirePartition('E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2');
// 5e symphonie, en la mineur : les deux appels, puis les entrées des violons 2, des altos et des violons 1.
const DESTIN_1 = lirePartition('E4 E4 E4 C4:2.5 D4 D4 D4 B3:3', 0.5);
const DESTIN_2 = lirePartition('E4 E4 E4 C4 F4 F4 F4 E4 C5 C5 C5 A4:2', 0.5);
// Dans l'antre du roi de la montagne, en la mineur : la première phrase a besoin de dièses, pas la deuxième.
const ANTRE_1 = lirePartition('A3 B3 C4 D4 E4 C4 E4:1 D#4 B3 D#4:1 D4 A#3 D4:1', 0.5);
const ANTRE_2 = lirePartition('A3 B3 C4 D4 E4 C4 E4 A4 G4 E4 C4 E4 G4:2', 0.5);

/** Refrain : une phrase à reprendre dans la zone d'un monde, `decalage` en demi-tons. */
export interface Refrain {
  genre: 'refrain';
  monde: number;
  parties: readonly { partition: readonly NotePartition[]; decalage: number }[];
}
/** Couplet : des notes isolées de la zone d'un monde, prises hors de la mélodie. */
export interface Couplet {
  genre: 'couplet';
  monde: number;
  nombre: number;
}
export interface Melodie {
  titre: string;
  titreAnglais: string;
  auteur: string;
  /** Temps par minute. */
  tempo: number;
  naturelles: readonly (Refrain | Couplet)[];
  dieses: readonly (Refrain | Couplet)[];
  /** Air entier, rejoué à la victoire ; son début annonce le combat. `vitesse` multiplie le tempo. */
  final: readonly { partition: readonly NotePartition[]; vitesse: number }[];
}

const refrain = (monde: number, ...parties: [readonly NotePartition[], number][]): Refrain => ({
  genre: 'refrain',
  monde,
  parties: parties.map(([partition, decalage]) => ({ partition, decalage })),
});
const couplet = (monde: number, nombre: number): Couplet => ({ genre: 'couplet', monde, nombre });

/** Mélodie de chaque boss, par identifiant de combat. */
export const MELODIES: Readonly<Record<string, Melodie>> = {
  '1-4': {
    titre: 'L’Ode à la joie',
    titreAnglais: 'Ode to Joy',
    auteur: 'Beethoven',
    tempo: 150,
    naturelles: [
      refrain(0, [ODE_1, -17]),
      couplet(0, 2),
      refrain(0, [ODE_2, -12]),
      couplet(0, 3),
      refrain(0, [ODE_1, 0]),
    ],
    dieses: [refrain(0, [ODE_1, -20]), couplet(0, 2), refrain(0, [ODE_2, -10]), couplet(0, 3), refrain(0, [ODE_1, -1])],
    final: [
      { partition: ODE_1, vitesse: 1 },
      { partition: ODE_2, vitesse: 1 },
    ],
  },
  '2-4': {
    titre: 'La 5e symphonie',
    titreAnglais: 'Symphony No. 5',
    auteur: 'Beethoven',
    tempo: 180,
    naturelles: [
      refrain(0, [DESTIN_1, -19]),
      couplet(0, 3),
      refrain(0, [DESTIN_1, -12], [DESTIN_2, -12]),
      couplet(0, 3),
      refrain(1, [DESTIN_1, -12], [DESTIN_2, -12]),
      couplet(1, 2),
      refrain(1, [DESTIN_2, 0]),
    ],
    dieses: [
      refrain(0, [DESTIN_1, -18]),
      couplet(0, 3),
      refrain(0, [DESTIN_1, -15], [DESTIN_2, -15]),
      couplet(0, 3),
      refrain(1, [DESTIN_1, -14], [DESTIN_2, -14]),
      couplet(1, 2),
      refrain(1, [DESTIN_2, -3]),
    ],
    final: [
      { partition: DESTIN_1, vitesse: 1 },
      { partition: DESTIN_2, vitesse: 1 },
    ],
  },
  '3-4': {
    titre: 'Dans l’antre du roi de la montagne',
    titreAnglais: 'In the Hall of the Mountain King',
    auteur: 'Grieg',
    tempo: 140,
    naturelles: [
      refrain(0, [ANTRE_2, -12]),
      couplet(0, 3),
      refrain(1, [ANTRE_2, -7]),
      couplet(1, 4),
      couplet(2, 3),
      refrain(2, [ANTRE_2, 0]),
    ],
    dieses: [
      refrain(0, [ANTRE_1, -10]),
      couplet(0, 3),
      refrain(1, [ANTRE_2, -9]),
      couplet(1, 4),
      couplet(2, 3),
      refrain(2, [ANTRE_1, 2]),
    ],
    final: [
      { partition: ANTRE_1, vitesse: 1 },
      { partition: ANTRE_2, vitesse: 1 },
      { partition: ANTRE_1, vitesse: 1.5 },
      { partition: ANTRE_2, vitesse: 1.8 },
    ],
  },
};

/** Ce que le joueur touche : une case, et le nombre de fois que le jeu fait entendre la note. */
export interface Touche {
  position: Position;
  repetitions: number;
}
/**
 * Place une phrase sur le manche, cases `caseMin` à `caseMax`. Les notes répétées se réunissent en une touche. Quand
 * une hauteur a plusieurs places dans la zone, prend la première qui n'est pas dans `dejaVues` (complété au passage).
 */
export function placer(r: Refrain, caseMin: number, caseMax: number, dejaVues: Set<string>): Touche[] {
  const touches: Touche[] = [];
  let avant = -1;
  for (const { partition, decalage } of r.parties)
    for (const note of partition) {
      const midi = note.midi + decalage;
      if (midi === avant) {
        touches[touches.length - 1]!.repetitions++;
        continue;
      }
      avant = midi;
      const places = NUMEROS_CORDES.map((corde): Position => ({
        corde,
        case: midi - noteDePosition({ corde, case: 0 }).midi,
      })).filter((p) => p.case >= caseMin && p.case <= caseMax);
      const position = places.find((p) => !dejaVues.has(`${p.corde}-${p.case}`)) ?? places[0];
      if (!position) throw new Error(`Note ${midi} absente des cases ${caseMin} à ${caseMax}`);
      dejaVues.add(`${position.corde}-${position.case}`);
      touches.push({ position, repetitions: 1 });
    }
  return touches;
}

/** Instants (ms) où jouer l'air, et sa durée. `tempsMax` : ne garder que le début, en temps. */
export function jouerAir(
  melodie: Melodie,
  tempsMax = Infinity,
): { notes: { midi: number; aMs: number }[]; dureeMs: number } {
  const notes: { midi: number; aMs: number }[] = [];
  let aMs = 0;
  let temps = 0;
  for (const { partition, vitesse } of melodie.final)
    for (const note of partition) {
      if (temps >= tempsMax) return { notes, dureeMs: aMs };
      notes.push({ midi: note.midi, aMs });
      aMs += (note.temps * 60_000) / (melodie.tempo * vitesse);
      temps += note.temps;
    }
  return { notes, dureeMs: aMs };
}
