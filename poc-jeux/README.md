# POC « Trois jeux »

Trois jeux jouables pour rendre l'apprentissage du manche plus prenant (demande de l'utilisateur du 30/12/2026). Sans guitare, au doigt, sur téléphone en portrait. TypeScript, Vite et canvas, sans framework ; tous les graphismes et les sons sont faits par le code.

| Jeu                    | Dossier      | Exercice                   | Ressort                                                     |
| ---------------------- | ------------ | -------------------------- | ----------------------------------------------------------- |
| Les Gardiens du manche | `src/duel/`  | nom et corde → case        | progression : 12 combats, 3 mondes, boss à riffs de 3 notes |
| Néon Drive             | `src/route/` | case → nom, 3 choix        | vitesse, série et record                                    |
| Ciel de cordes         | `src/ciel/`  | nom → toutes ses positions | collection de 12 constellations qui pâlissent avec le temps |

## Commun aux trois (`src/commun/`)

- `maitrise.ts` : mémoire par position et par compétence, boîtes de 0 à 5. Au-delà de la boîte 2, une note ne monte qu'en revenant après un délai (12 h, 3, 7 puis 21 jours). Sert au tirage et à la carte « Ton manche ».
- `progression.ts` : points et rangs, défi du jour (jouer aux trois jeux), série de jours (un jour manqué est pardonné). Enregistré dans `localStorage` (`fretmap.poc-jeux.v1`), à part de l'application.
- `src/music/` : copie figée de `app/src/music/`, avec ses tests.

## Règles à régler après essais

Les valeurs sont des points de départ, sans mesure : temps par note (10 s à 8 s au duel, 7 s puis × 0,93 par secteur dans la course), réponse rapide à 2,5 s, seuils d'étoiles, délais de révision. Elles sont en constantes en tête de chaque `regles.ts`.

Limites : pas de journal exportable ni de micro. La batterie de la course n'est pas calé sur les portes.

## Commandes

`npm run dev`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e` (port 4175). `node scripts/page-unique.mjs <sortie>` réunit le build en une seule page HTML.
