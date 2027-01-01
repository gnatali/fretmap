import { LANGUES, langueCourante } from './langue';

declare global {
  interface Window {
    /** Posé par le script de GoatCounter. */
    goatcounter?: { count(visite: { path: string; title: string; event: boolean }): void };
  }
}

/** Code du compte GoatCounter (`<code>.goatcounter.com`). Vide : aucun comptage. */
export const CODE_GOATCOUNTER: string = 'fretmap';

/** Seul site compté : ni le développement, ni les tests, ni une copie du dépôt publiée ailleurs. */
const HOTE = 'gnatali.github.io';

/** Compte les visites du site public, sans cookie (spec §7). Sans réseau, le script ne se charge pas, sans effet. */
export function compterVisites(code = CODE_GOATCOUNTER, hote = location.hostname): void {
  if (!code || hote !== HOTE) return;
  const script = document.createElement('script');
  script.async = true;
  script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  // Version figée et vérifiée par le navigateur : https://www.goatcounter.com/help/countjs-versions
  script.src = 'https://gc.zgo.at/count.v5.js';
  script.crossOrigin = 'anonymous';
  script.integrity = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
  // Le script compte la page dès qu'il se charge ; la langue de l'interface s'y ajoute comme un événement.
  script.addEventListener('load', () => {
    const langue = langueCourante();
    window.goatcounter?.count({ path: `interface-${langue}`, title: `Interface : ${LANGUES[langue]}`, event: true });
  });
  document.head.append(script);
}
