// Textes de l'interface en anglais : mêmes clés que `textes.ts` (vérifié par le type `Textes`).
import type { Textes } from './textes';

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}
function cents(value: number): string {
  const rounded = Math.round(value);
  if (rounded === 0) return '0 cents';
  return `${rounded > 0 ? '+' : '−'}${plural(Math.abs(rounded), 'cent')}`;
}
function dbfs(value: number): string {
  const rounded = Math.round(value);
  return `${rounded < 0 ? '−' : ''}${Math.abs(rounded)} dBFS`;
}
function position(string: number, fret: number): string {
  return fret === 0 ? `String ${string}, open` : `String ${string}, fret ${fret}`;
}
function frets(list: readonly number[]): string {
  if (list.length === 1) return `at fret ${list[0]}`;
  return `at frets ${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
}
function location(name: string, positions: readonly { corde: number; case: number }[], withString: boolean): string {
  return withString
    ? `${name} is ${frets(positions.map((p) => p.case))}`
    : `${name} is ${positions.map((p) => `string ${p.corde}`).join(' or ')}, open`;
}

/** Messages de `audio/micro.ts`, en français dans le module copié du POC. */
const MIC_ERRORS: readonly (readonly [debut: string, anglais: string])[] = [
  [
    'Accès au micro refusé',
    'Microphone access denied. Allow the microphone for this site in your browser settings, then start it again.',
  ],
  ['Aucun micro', 'No usable microphone was found. Plug one in, then try again.'],
  ['Le micro est inaccessible', 'The microphone is unavailable: another app may be using it.'],
  ['Le micro exige', 'The microphone needs a secure page: open the page through https:// or http://localhost.'],
];

export const EN: Textes = {
  titre: 'fretmap',
  sousTitre: 'Learn the notes on the guitar fretboard',
  lienPoc: 'Try note detection (POC)',
  ecrans: 'Screens',
  niveauxAtteints: (mode1, difficulte, mode2) =>
    `Level reached: ${mode1} in mode 1 (${difficulte.toLowerCase()}), ${mode2} in mode 2`,
  entrees: {
    mode1: { titre: 'Mode 1', description: 'Falling notes: touch the fret, no guitar needed' },
    mode2: { titre: 'Mode 2', description: 'Play the requested note on your guitar' },
    accordeur: { titre: 'Tuner', description: 'Tune all six strings' },
    statistiques: { titre: 'Statistics', description: 'Accuracy, fret by fret' },
    reglages: { titre: 'Settings', description: 'Tolerance, display, progress' },
  },
  phrases: {
    pourcent: (n) => `${n}%`,
    secondes: (s) => `${s} s`,
    deuxPoints: ':',
    exclamation: '!',
    emplacement: location,
    consigneCorde: (nom, corde) => `${nom} · string ${corde}`,
    consigneAVide: (nom) => `${nom} · open`,
  },
  arreter: 'Stop',
  retour: 'Back',
  sauvegardeImpossible: 'Progress not saved: the browser storage is full or unavailable.',
  quiz: {
    niveau: 'Level',
    nomNiveau: (niveau, description, verrouille = false) =>
      `${niveau} · ${description}${verrouille ? ' (locked)' : ''}`,
    versNiveau: (suivant, taux, requises, reussites, reponses) =>
      `Level ${suivant} unlocks at ${taux}% correct over the last ${requises} answers` +
      (reponses ? `: ${reussites} out of ${reponses} so far.` : '.'),
    dernierNiveau: 'Last level: free practice.',
    entrainement: (atteint) => `Practice: only answers at level ${atteint} count towards progress.`,
    debloque: (niveau, description) => `Well done, level ${niveau} unlocked: ${description}.`,
    score: (bonnes, questions) => `${bonnes} / ${questions}`,
    pourcentage: (p) => (p === null ? '–' : `${p}%`),
    serie: (serie, meilleure) => `Streak ${serie} (best: ${meilleure})`,
  },
  mode1: {
    titre: 'Falling notes',
    regles:
      'Notes fall along their string: touch the fret that gives the note before it reaches the bottom. ' +
      'An open string shows only the name: touch the open string. Each wrong fret costs 50 points; ' +
      'on the 3rd, the note is lost. Speed rises as you succeed; once every note is played well enough, ' +
      'you move up a level and 3 notes are added. Each difficulty has its own level.',
    commencer: 'Start with open strings',
    reprendre: (niveau, notes) => `Resume at level ${niveau} (${plural(notes, 'note')})`,
    recommencer: 'Start over with open strings',
    confirmerRecommencer: (niveau, difficulte) =>
      `Start again from open strings in ${difficulte.toLowerCase()}? You will lose level ${niveau}; ` +
      'other difficulties, records and statistics are kept.',
    confirmer: 'Start over',
    annuler: 'Cancel',
    records: (difficulte) => `Records in ${difficulte.toLowerCase()}`,
    difficulte: 'Difficulty',
    recordValeurs: (score, niveau) => `${score} points · level ${niveau}`,
    aucunRecord: 'No games yet.',
    journal: 'Game log',
    exporter: (parties) => `Export the log (${plural(parties, 'game')})`,
    journalNonEnregistre: 'Game not saved to the log: the browser storage is full.',
    retour: 'Back to home',
  },
  difficultes: { facile: 'Easy', normal: 'Normal', difficile: 'Hard', hardcore: 'Hardcore' },
  aidesDifficulte: {
    facile: 'Natural notes, slow fall; 2 tries per note; the right fret is shown after a mistake',
    normal: 'Medium fall; 3 tries per note, level up at 80%',
    difficile: 'Fast fall; 4 tries per note, answers within 1 s, level up at 90%',
    hardcore: 'Fast fall; each note 4 times out of 5 with no mistake, within 1.5 s',
  },
  partie: {
    score: 'Score',
    niveau: 'Level',
    notes: 'Notes',
    notesValidees: 'Notes of this level completed towards the next one',
    reussite: 'Accuracy',
    vitesse: 'Speed',
    arreter: 'Stop',
    pause: 'Pause',
    enPause: 'Paused',
    reprendre: 'Resume',
    compteARebours: 'Starting in',
    repriseDans: 'Resuming in',
    niveauValide: (niveau, bonus) => `Level ${niveau} complete! +${bonus}`,
    nouvellesNotes: 'New notes:',
    mancheComplet: 'The whole fretboard is complete!',
    naturellesCompletes: 'Every natural note on the fretboard is complete!',
    continuerNiveau: (niveau) => `Continue to level ${niveau}`,
    plafond: (vitesse) => `Top speed for this level: ${vitesse}`,
    qualites: { parfait: 'Perfect', bien: 'Good', juste: 'Correct' },
    fausse: 'Wrong fret',
    perdue: 'Lost',
    ratee: 'Missed',
  },
  fin: {
    titre: 'Game over',
    difficulte: 'Difficulty',
    notesValidees: 'Notes completed',
    aTravailler: 'needs practice',
    nouveauRecord: 'New record!',
    score: 'Score',
    niveaux: 'Level',
    niveauxValeurs: (depart, atteint) => (depart === atteint ? `${atteint}` : `${depart} → ${atteint}`),
    essais: 'Notes played',
    justes: 'Correct notes',
    fausses: 'Wrong frets',
    perdues: 'Notes lost (3 wrong frets)',
    ratees: 'Notes missed',
    meilleureSerie: 'Best streak',
    vitesseMax: 'Top speed',
    delaiMedian: 'Median response time',
    reussiteNiveau: 'Level accuracy',
    notesDuNiveau: 'Notes in this level',
    colonneNote: 'Note',
    colonneEssais: 'Tries',
    colonneReussite: 'Accuracy',
    continuer: (niveau) => `Continue at level ${niveau}`,
    exporter: 'Export the log',
  },
  mode2: {
    titre: 'Mode 2',
    afficherCase: 'Show the fret',
    question: 'Play',
    surLaCorde: 'on string',
    aVide: 'open string',
    caseDemandee: (numeroCase) => (numeroCase === 0 ? 'open' : `fret ${numeroCase}`),
    consigne: 'Mute the previous string before you play.',
    juste: (note, ecart) => `Correct: ${note}, ${cents(ecart)}`,
    faux: (note) => `Wrong: you played ${note}`,
    ancienneNote: (note) => `${note}: the previous note is still ringing. Mute the string, then play again.`,
    nonReconnue: 'Note not recognised, play it again',
    jouez: 'Play the note…',
    rappel: (nom, positions, cordeDemandee, corde) =>
      `Reminder: ${cordeDemandee ? `on string ${corde}, ` : ''}${location(nom, positions, cordeDemandee)}`,
    enDirect: 'Note heard',
    aucuneNote: '–',
    frequence: (hz) => `${hz.toLocaleString('en-US', { maximumFractionDigits: 1 })} Hz`,
    cents,
    niveauSonore: 'Sound level',
    historique: 'Latest answers',
    reponse: (juste, jouee, demandee) => (juste ? `${jouee} (correct)` : `${jouee} instead of ${demandee}`),
  },
  accordeur: {
    titre: 'Tuner',
    accordage: 'Tuning',
    nomAccordage: (nom, notes) => `${nom === 'Demi-ton plus bas' ? 'Half step down' : nom}: ${notes}`,
    mode: 'Mode',
    modes: { cordes: 'Strings', chromatique: 'Chromatic' },
    choixCorde: 'String to tune',
    auto: 'Auto',
    autoDetail: 'nearest',
    cible: (hz) => `target ${hz.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Hz`,
    cordeProche: 'nearest string',
    noteProche: 'nearest note',
    aiguille: 'Distance from the target note',
    jouez: 'Play a string',
    attente: '…',
    juste: (ecart) => `In tune ✓ (${cents(ecart)})`,
    ecart: (ecart, horsEchelle) => `${cents(ecart)} · ${horsEchelle ? 'much ' : ''}too ${ecart < 0 ? 'low' : 'high'}`,
    centre: (ecart) => cents(ecart),
    a4: (la4) => `Reference ${la4} (Hz)`,
    bip: 'Beep when the string is in tune',
  },
  reglages: {
    titre: 'Settings',
    affichage: 'Display',
    notation: 'Note names',
    mode2: 'Mode 2',
    tolerance: 'Required accuracy',
    tolerances: { 50: 'Semitone (default)', 30: '±30 cents', 20: '±20 cents' },
    octaveStricte: 'Strict octave (E2 and E3 are no longer equivalent)',
    afficherCaseMode2: 'Show the fret in the question',
    microEtSon: 'Microphone and sound',
    a4: (la4) => `Reference ${la4}, from 430 to 450 Hz`,
    seuil: (db) => `Silence threshold: ${dbfs(db)} (background noise + 10 dB)`,
    mesurer: 'Measure background noise',
    mesureEnCours: 'Don’t play: measuring background noise (2 s)…',
    mesureFaite: (db) => `Threshold set to ${dbfs(db)}.`,
    retourSonore: 'Sound feedback: beep when the note or string is right',
    progression: 'Progress',
    conseilExport: 'The browser may erase this site’s data: export your progress from time to time.',
    exporter: 'Export progress',
    importer: 'Import progress',
    importInvalide: 'This file is not an exported fretmap progress file.',
    confirmerImport: 'Replace your current progress with the one in this file?',
    remplacer: 'Replace',
    importFait: 'Progress imported.',
    reinitialiser: 'Reset progress',
    confirmerReinitialisation: 'Erase your level, scores and statistics? Settings are kept.',
    effacer: 'Erase',
    reinitialisationFaite: 'Progress reset.',
    annuler: 'Cancel',
  },
  installation: {
    titre: 'App',
    bouton: 'Install on the home screen',
    faite: 'Fretmap is installed: open it from your home screen, even offline.',
    aide:
      'To get it on your home screen: Chrome’s ⋮ menu, then “Add to Home screen” ' +
      '(on iPhone: Share, then “Add to Home Screen”).',
  },
  micro: {
    explication:
      'The page listens to your guitar through the device’s microphone. The browser will ask for permission; ' +
      'the sound is neither recorded nor sent. When it starts, don’t play for 2 s: background noise is measured.',
    demarrer: 'Start the microphone',
    couper: 'Turn off the microphone',
    demarrage: 'Requesting microphone access…',
    calibrage: 'Don’t play: measuring background noise (2 s)…',
    interrompu: 'Microphone off: the app went to the background. Start the microphone to resume.',
    traitements: (noms) => `The browser left these on: ${noms.join(', ')}. Detection may be less reliable.`,
    nomsTraitements: {
      echoCancellation: 'echo cancellation',
      noiseSuppression: 'noise suppression',
      autoGainControl: 'automatic gain',
    },
    erreur: (message) =>
      MIC_ERRORS.find(([debut]) => message.startsWith(debut))?.[1] ??
      message.replace('Impossible de démarrer le micro :', 'Could not start the microphone:'),
  },
  niveaux: {
    1: 'Open strings',
    2: 'Frets 0 to 5, natural notes',
    3: 'Frets 0 to 5, all notes',
    4: 'Frets 0 to 7, natural notes',
    5: 'Frets 0 to 7, all notes',
    6: 'Frets 0 to 12, natural notes',
    7: 'Frets 0 to 12, all notes',
  },
  notations: {
    'les-deux': 'Both: E (Mi)',
    francaise: 'French: Mi',
    'anglo-saxonne': 'English: E',
  },
  manche: {
    nom: 'Fretboard',
    corde: (corde) => `String ${corde}`,
    case: 'Fret',
    position,
    marque: { juste: 'right answer', faux: 'wrong answer', attendue: 'right fret' },
    aVide: 'Open',
  },
  statistiques: {
    titre: 'Statistics',
    mode: { 1: 'Mode 1: accuracy by position', 2: 'Mode 2: accuracy by requested position' },
    aucune: (mode) => `No answers recorded yet: play mode ${mode}.`,
    niveauAtteint: (niveau, description) => `Level reached: ${niveau} (${description}).`,
    jeu: (difficulte, niveau, notes) => `${difficulte} game at level ${niveau} (${plural(notes, 'note')}).`,
    records: 'Game records',
    record: (difficulte, score, niveau) => `${difficulte}: ${score} points, level ${niveau}`,
    tentatives: (n) => plural(n, 'answer'),
    reussite: (p) => `${p}% correct`,
    tempsMoyen: (ms) => `average time ${(ms / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} s`,
    cellule: (corde, numeroCase, taux, tentatives) =>
      `${position(corde, numeroCase)}: ${taux === null ? 'not played yet' : `${taux}% of ${plural(tentatives, 'answer')}`}`,
    legende: 'Red: under 50%. Orange: under 80%. Green: 80% or more. Grey: not played yet.',
  },
};
