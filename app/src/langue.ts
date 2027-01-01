// Langue de l'interface. Les écrans lisent la langue quand ils se dessinent : après `definirLangue`, l'écran affiché est
// à redessiner (le bouton est sur la page d'accueil, qui le fait).
export type Langue = 'fr' | 'en';
/** Nom de chaque langue dans sa propre langue. */
export const LANGUES: Readonly<Record<Langue, string>> = { fr: 'Français', en: 'English' };

/** Première langue du navigateur que le site parle ; l'anglais s'il n'en parle aucune. */
export function langueDuNavigateur(preferees: readonly string[] = navigator.languages): Langue {
  const connues = preferees.map((l) => l.toLowerCase().split('-')[0]);
  return connues.find((l): l is Langue => l === 'fr' || l === 'en') ?? 'en';
}

let langue: Langue = 'fr';
export const langueCourante = (): Langue => langue;
export function definirLangue(l: Langue): void {
  langue = l;
}
/** Texte dans la langue courante : français, puis anglais. */
export const t = (francais: string, anglais: string): string => (langue === 'en' ? anglais : francais);
/** Nombre écrit dans la langue courante : « 1 250 » ou « 1,250 ». */
export const nombre = (n: number, options?: Intl.NumberFormatOptions): string =>
  n.toLocaleString(langue === 'en' ? 'en-US' : 'fr-FR', options);
