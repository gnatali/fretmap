---
paths:
  - "poc-jeux/**"
---
# Code du POC « Trois jeux »

- TypeScript et canvas, sans Svelte. Chaque jeu : `regles.ts` (logique pure, temps passé en paramètre, testée), `scene.ts` (dessin), `ecran.ts` (DOM et enchaînement).
- `src/music/` : copie figée de `app/src/music/`, ne pas la modifier.
- Le temps du jeu vient de `lancerBoucle` (`commun/ui.ts`) : il s'arrête en pause et quand la page est cachée. Ne pas utiliser `performance.now()` dans les jeux.
- Manche dans le sens de l'application : cordes en colonnes, corde 6 à gauche.
- Chiffres et phrases en Lexend : dans Pixelify Sans, 5 se lit S et 2 se lit 8.
- Tests e2e : la bonne réponse porte `data-bonne`.
- Avant de pousser, dans `poc-jeux/` : `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e` (port 4175, `CHROMIUM_PATH=/opt/pw-browsers/chromium` en local).
