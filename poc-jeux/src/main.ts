import '@fontsource/lexend/latin-400.css';
import '@fontsource/lexend/latin-700.css';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/audiowide/latin-400.css';
import '@fontsource/cormorant-upright/latin-600.css';
import './styles.css';
import { ecranAccueil } from './accueil';
import { ecranCiel } from './ciel/ecran';
import { charger, enregistrer, type Jeu } from './commun/progression';
import { Sons } from './commun/sons';
import type { App, Ecran } from './commun/ui';
import { ecranDuel } from './duel/ecran';
import { ecranRoute } from './route/ecran';

const ECRANS: Record<Jeu, Ecran> = { duel: ecranDuel, route: ecranRoute, ciel: ecranCiel };

/** localStorage peut être refusé (navigation privée, page intégrée) : les jeux marchent alors sans sauvegarde. */
function stockage(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

const racine = document.getElementById('app')!;
const store = stockage();
const progression = charger(store);
const sons = new Sons();
sons.actif = progression.son;
let quitter = () => {};

const app: App = {
  progression,
  sons,
  sauver: () => void enregistrer(store, progression),
  accueil: () => afficher(''),
};

function afficher(nom: string): void {
  if (location.hash.slice(1) !== nom) location.hash = nom;
  ouvrir(nom);
}
let affiche: string | null = null;
function ouvrir(nom: string): void {
  affiche = nom;
  quitter();
  racine.removeAttribute('style');
  quitter = (ECRANS[nom as Jeu] ?? ecranAccueil(afficher))(racine, app);
  scrollTo(0, 0);
}
// Bouton « retour » du téléphone, ou lien direct vers un jeu (#duel, #route, #ciel).
addEventListener('hashchange', () => {
  const nom = location.hash.slice(1);
  if (nom !== affiche) ouvrir(nom);
});
addEventListener('pointerdown', () => sons.reveiller(), { once: true });
// Les dessins utilisent les polices : attendre qu'elles soient prêtes, sans bloquer si elles manquent.
void Promise.race([
  Promise.all(
    ['16px Lexend', '700 16px Lexend', '700 16px "Pixelify Sans"', '16px Audiowide'].map((f) => document.fonts.load(f)),
  ),
  new Promise((fini) => setTimeout(fini, 1500)),
]).finally(() => ouvrir(location.hash.slice(1)));
