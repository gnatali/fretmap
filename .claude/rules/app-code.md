---
paths:
  - "app/src/**"
  - "app/tests/**"
  - "app/hors-ligne/**"
  - "app/public/**"
---
# Code de l'application

- Svelte 5 (runes : `$state`, `$derived`, `$props`), sans SvelteKit. `App.svelte` choisit l'écran affiché.
- La logique métier est en TypeScript pur dans `music/`, `progression/`, `quiz/`, `jeu/` et `audio/` ; `music/`, `progression/`, `quiz/` et `jeu/` ne touchent pas au DOM. Les composants (`ui/ecrans/`, `ui/composants/`) affichent l'état et transmettent les actions.
- Tous les textes de l'interface sont dans `ui/textes.ts`, sauf ceux des trois jeux, dans leurs écrans (`jeux/`).
- `jeux/` : les trois jeux du mode 1 (spec §5.1), copiés de `poc-jeux/src/` puis adaptés. Règles pures dans `*/regles.ts`, `commun/maitrise.ts` et `commun/progression.ts` ; `scene.ts` et `ecran.ts` dessinent (canvas et DOM, sans Svelte). `ui/ecrans/Jeux.svelte` les relie à l'état ; c'est la page d'accueil du site. L'ancienne (`AncienAccueil.svelte`, prop `ancien` de `App.svelte`, `/?ancien` en e2e) mène à « Notes qui tombent ». Noms de notes : `nomCourt` ou `nomDouble` de `commun/ui.ts`, qui suivent la notation. Styles : tout sous `.jeux` ; ne pas y reprendre une classe globale de `src/styles.css` (`.annonce`, `.alerte`), elle s'y appliquerait. En e2e, la bonne réponse porte `data-bonne`.
- `jeu/` : « Notes qui tombent » (spec §5.1), copié de `poc-chute/src/jeu/` (mode progressif mis à plat) puis adapté au toucher (`partie.ts`, `journal.ts`). Le temps est passé en paramètre (pas de `performance.now()`) ; l'écran fait passer tous les temps par `HorlogeJeu` (pauses). Réglages : `reglagesDe(difficulte)` de `niveauxDifficulte.ts` (les valeurs par défaut du POC, avec `REGLAGES_DIFFICULTE` : vitesse, essais minimum, rapidité et seuils selon la difficulté ; `AIDE_APRES_ERREUR` pour l'écran ; `NATURELLES_SEULES` : le facile ne tire que des notes naturelles, `notesAAjouter` de `difficulte.ts`), sans autre réglage à l'écran. Chaque difficulté a son niveau et ses notes (`ProgressionJeu.niveaux`). Une note est validée par `Partie.noteValidee` (hardcore : `acquise` de `reussite.ts`, règle `ACQUISE` ; une note non acquise a le poids de tirage maximal), sur les essais du niveau en cours (`Partie.essais`, vidé avec les notes acquises à chaque passage de niveau, version 3.10) ; une note ratée revient `TIRAGES_AVANT_RETOUR` tirages plus tard (`Partie.retourDu`). Le script du skill `analyser-journal-mode1` rejoue ces règles (vitesse comprise) : le garder à jour quand elles changent. Tests : `hasard = () => 0` tire toujours Mi sur la corde 6 au niveau 1 (pas de passage de niveau) ; un hasard qui tourne est nécessaire pour passer un niveau.
- Tests de composants du jeu : importer `tests/unit/resize-observer.ts` (jsdom n'a pas ResizeObserver) ; faux minuteurs avec `requestAnimationFrame` et `performance`. En e2e, la note attendue porte `data-reponse` (sa bonne case).
- `audio/`, `music/notes.ts` et `music/accordages.ts` sont des copies du POC (seul Prettier les a reformatés). Ne les modifier que sur mesure, en le notant dans le commit.
- TypeScript 6.0, pas 7 : `typescript-eslint` et `svelte-check` ne prennent pas encore TypeScript 7.
- Tests dans `tests/unit/*.test.ts` (environnement node) ; un test de composant commence par `// @vitest-environment jsdom` et utilise `@testing-library/svelte`.
- `hors-ligne/` : service worker (spec §7), complété au build par `plugin.ts` (liste des fichiers et version). Il ne répond que pour la page de l'application et ses fichiers : les POC, publiés sous la même adresse, doivent passer à côté. Absent de `npm run dev`. Icônes PNG de `public/` : tirées de `icone.svg` (la masquable a son dessin réduit à 82 %) ; les refaire si elle change.
- Cibles tactiles d'au moins 44 px, couleurs par variables de `styles.css` (clair et sombre, contrastes AA).
- Tests de bout en bout dans `tests/e2e/*.spec.ts` (Playwright, profil téléphone Pixel 7, sur `vite preview`). En local, lancer avec `CHROMIUM_PATH=/opt/pw-browsers/chromium` si le Chromium de `@playwright/test` n'est pas installé.
- Avant de pousser : `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e`.
