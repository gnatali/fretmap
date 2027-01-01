// Noms des mondes et des monstres à l'écran : en français ceux des règles (`regles.ts`), en anglais ceux d'ici.
import { t } from '../../langue';

export const NOMS_ANGLAIS: Readonly<Record<string, string>> = {
  'La forêt du sillet': 'The Forest of the Nut',
  'Les forges du milieu': 'The Midneck Forges',
  'Les pics des aigus': 'The High Peaks',
  'Croche-patte': 'Quaverpaw',
  Médiatroll: 'Plectroll',
  'Chauve-sourdine': 'Mute Bat',
  'Ampli-gueule': 'Ampmaw',
  'Métronome maudit': 'Cursed Metronome',
  Braisillon: 'Emberling',
  'Croche-braise': 'Ember Quaver',
  'Grosse Caisse': 'Big Bass Drum',
  Larsen: 'Feedback',
  'Métronome givré': 'Frozen Metronome',
  'Sourdine des neiges': 'Snow Mute',
  'Le Maestro': 'The Maestro',
};
export const nomDe = ({ nom }: { nom: string }): string => t(nom, NOMS_ANGLAIS[nom] ?? nom);
