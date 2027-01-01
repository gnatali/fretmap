# Revue des spécifications de l'application

Revue de [`specs-app-apprentissage-manche.md`](specs-app-apprentissage-manche.md) (version 1, fournie le 26/10/2026) au regard des résultats du POC ([`poc-guitare/SYNTHESE.md`](../poc-guitare/SYNTHESE.md)). Les corrections sont reportées dans la version 2 de la spécification.

**Points tranchés le 26/10/2026** : toutes les propositions sont acceptées, l'interface sera en Svelte (tableau en fin de document).

## Écarts avec les résultats du POC

| # | § | Constat | Correction (version 2) |
|---|---|---|---|
| P1 | §3 | Les constantes « à reprendre du POC » ne sont pas chiffrées, et la liste mélange des valeurs du POC (fenêtre, stabilité) avec une « tolérance en cents » que le POC n'avait pas pour le mode 2. | Tableau des valeurs validées (fenêtre, clarté, plage, lissage, stabilité, attaque, tolérance d'octave, seuil de silence, délai de non-détection, accordeur). |
| P2 | §5.2, §2, §11 | « Cordes à vide et frettes 1 à 5, soit E2 à E5 environ » : faux. Les cases 0 à 5 vont de E2 à **A4**. Le POC a décidé (point I1) que le produit va jusqu'à E5, soit la case 12 de la corde 1. | Le mode 2 couvre les cases 0 à 12 (E2 à E5), sous réserve du scénario 6 du POC (cases 6 à 12) ; jusque-là, il est limité aux cases 0 à 5. |
| P3 | §9, §5.2 | « L'octave erronée est fréquente sur les notes aiguës » : ce n'est pas ce que le POC a mesuré. Les sauts d'octave venaient des cordes graves pendant la résonance (E2 → E3, F2 → F3) et de l'harmonique 4 (B3 → B5). Avec la tolérance d'octave, il n'y a eu aucune erreur d'octave à l'attaque (230 notes). Le filtre de clarté ne règle pas ce problème. | §9 réécrit : tolérance d'octave obligatoire ; l'option « octave stricte » est possible techniquement. |
| P4 | §5.2, §5.4, §9 | Tolérance de ±30 cents par défaut, ±20 en option. Le POC a mesuré des notes justes jouées jusqu'à +30 cents (F2 corde 6 case 1 : +30, G2 : +20, G#2 : +12), à cause de la pression du doigt et de la justesse de la guitare près du sillet, et jusqu'à 13 cents avec un vibrato léger. Avec ±30, une partie de ces notes serait refusée ; avec ±20, davantage. Le POC validait sur le demi-ton (nom de la note). | Par défaut : le demi-ton (±50 cents), comme dans le POC. ±30 et ±20 deviennent des options « justesse » pour les niveaux avancés. **Confirmé.** |
| P5 | §5.2 | « Détection stable pendant 100 ms » ne suffit pas : pendant la résonance, la note stable change sans nouvelle attaque (résonance de caisse vers 95 à 110 Hz, harmoniques), et au changement de corde la corde précédente sonne encore (4 des 7 erreurs de la session de 19:54). | Règles du POC reprises : seule compte la première note stable après une attaque ; la note de la question précédente est ignorée une fois ; une attaque sans note au bout de 1,5 s affiche « note non reconnue » sans compter d'erreur. |
| P6 | §5.2, §6 | Le micro identifie une hauteur, pas une position. Il ne peut pas vérifier la corde jouée (B4 = corde 2 case 12 = corde 1 case 7), ni l'octave quand l'octave n'est pas stricte. | La spécification le dit : la corde est une consigne. Les statistiques du mode 2 sont attribuées à la position demandée. |
| P7 | §3 | « Android, navigateur Chrome » : les journaux du POC n'enregistrent pas le navigateur. | Laissé tel quel. **Confirmé** : le POC a été fait avec Chrome. |
| P8 | §10, §4 | « Le micro n'est pas testable en CI. » Pendant le POC, la campagne a été testée dans Chromium avec un fichier WAV en guise de micro (`--use-fake-device-for-media-stream`, `--use-file-for-fake-audio-capture`). | Test end-to-end du mode 2 avec des sons enregistrés ou synthétiques. La checklist manuelle reste nécessaire. |
| P9 | §5.4, §7 | Le calibrage du seuil de silence n'a pas de moment défini. Le POC a montré qu'une mesure faite pendant qu'on joue fixe un seuil trop haut et bloque toute détection. | Calibrage de 2 s au démarrage du micro, avec la consigne « ne jouez pas » ; relançable depuis les réglages. |
| P10 | §9 | Latence : la condition « si elle dépasse 300 ms sur Android » est déjà mesurée. Médiane de 183 à 200 ms, maximum 283 ms, 229 sur 229 sous 300 ms, avec une fenêtre de 4096 échantillons. La latence d'entrée du matériel n'est pas comprise dans ces chiffres. | Valeurs reportées ; la fenêtre de 2048 reste une réserve. |
| P11 | §2 | Les exclusions ne citent pas ce que le POC n'a pas validé : la guitare électrique (hors périmètre), les ordinateurs (mode 2) et l'iPhone. | Ajouté aux exclusions et aux limites. |
| P12 | §5.2 | Affichage de la question. Le POC a montré qu'afficher la corde et la case rend le jeu fluide, mais teste alors la détection et non la connaissance du manche. | Par défaut, la question donne la note et la corde, et l'utilisateur cherche la case ; l'option « afficher la case » sert d'aide. |
| P13 | §5.3 | Accordeur : la zone orange (±15 cents) n'est pas mentionnée ; enseignement du POC : suivre la hauteur en continu, sans attendre d'attaque, avec la tolérance d'octave. | Ajouté. |
| P14 | §8 | Les règles de validation du mode 2 sont dans `poc-guitare/src/journal/campagne.ts` (`Campagne.traiterNote`), pas dans `audio/`. | §8 indique où les reprendre (`quiz/validation.ts`). |

## Incohérences internes

| # | § | Constat | Correction (version 2) |
|---|---|---|---|
| I1 | §5.1, §6, §7, §10 | Nombre de cases incohérent : « 15 cases (0 à 14) » avec un marqueur en case 15, `Case` de 0 à 15, une grille 6 × 16 et des tests sur 6 × 16 positions, alors que le niveau 5 s'arrête à la case 12. | Cases 0 à 12 partout (6 × 13 positions), marqueurs aux cases 3, 5, 7, 9 et 12 : c'est la plage du niveau 5 et la limite du mode 2 (E5). **Confirmé.** |
| I2 | §5.4 | Niveau 2 « cordes à vide, toutes les notes (dièses et bémols) » : impossible en accordage standard, les six cordes à vide sont E, A, D, G, B, E, déjà couvertes par le niveau 1. | Niveaux revus : 1 cordes à vide ; 2 cases 0 à 5, notes naturelles ; 3 cases 0 à 5, toutes les notes ; 4 cases 0 à 7 ; 5 cases 0 à 12. **Confirmé.** |
| I3 | §5.1 | Renvoi à une option « une seule position / toutes les positions » qui n'existe pas en 5.4. | Règle fixée : la question donne une note et une corde ; toute case de cette corde qui donne cette note est acceptée (case 0 et case 12 pour une corde à vide). |
| I4 | §6 | Statistiques « mises à jour dans le mode concerné », mais le modèle n'a pas de champ mode. | Champ `mode: 1 \| 2` ajouté à `Statistique`. |
| I5 | §5.4 | Dièses et bémols : aucune convention d'affichage. Le POC affiche en dièses. | Affichage en dièses (A#) en v1. |
| I6 | §5.1, §5.2, §2 | Le mode 2 est limité aux « frettes 1 à 5 » alors que les niveaux montent à la case 12 ; on ne sait pas si les niveaux valent pour les deux modes. | Niveaux communs aux deux modes ; un niveau dont les positions dépassent la plage validée du mode 2 y est limité à cette plage. |
| I7 | en-tête, §8, §12 | Dépôt « à confirmer » et `deploy.yml` : le dépôt `gnatali/fretmap` existe, avec `ci.yml` et `pages.yml`, et GitHub Pages publie actuellement le POC. L'arborescence place l'application à la racine du dépôt, où se trouvent déjà `poc-guitare/` et `docs/`. | Application dans `app/` ; Pages publie l'application à la racine du site et le POC sous `/poc/`. **Confirmé.** |
| I8 | §10 | Checklist manuelle « frettes 1 à 5, au moins 90 % » sans outil de mesure. | La campagne guidée du POC sert d'outil (scénarios 1, 3, 6 et 4) ; son journal est analysé avec le skill `analyser-journal`. |
| I9 | §6 | `tolerance: 20 \| 30 \| 50` sans valeur par défaut. | Défaut 50 (voir P4). |

## Décisions du 26/10/2026

| # | Question | Décision |
|---|---|---|
| P4 | Tolérance par défaut du mode 2 | Demi-ton (±50 cents) ; ±30 et ±20 en option |
| P7 | Navigateur utilisé pendant le POC | Chrome |
| I1 | Nombre de cases du manche | Cases 0 à 12 |
| I2 | Contenu des niveaux | Cordes à vide ; 0–5 naturelles ; 0–5 toutes ; 0–7 ; 0–12 |
| I7 | Emplacement de l'application dans le dépôt | `app/`, POC publié sous `/poc/` |
| P2 | Mode 2 au-delà de la case 5 | Ouvert après le scénario 6 du POC (H2 jusqu'à E5), à jouer avant la phase 4. **Fait le 27/10/2026** : 42/42, le mode 2 couvre les cases 0 à 12 |
| §4 | Interface | Svelte (sans SvelteKit) |

## Décisions du 27/10/2026

| # | Question | Décision |
|---|---|---|
| N1 | Notation des notes affichées | Réglage anglo-saxonne / française / les deux ; « les deux » par défaut (« Mi (E) ») |
| N2 | Numéro d'octave en notation française | Le même qu'en anglo-saxon (Mi2 = E2) |
| N3 | Niveaux | Sept : cordes à vide ; 0–5, 0–7 et 0–12, chacun en notes naturelles puis toutes les notes |
| N4 | Conditions de passage | Niveaux 1 et 2 : 80 % sur 20 questions ; 3 à 6 : 80 % sur 30 ; 7 : mode libre |
| N5 | Notation avant l'écran Réglages | Implémentée dès la phase 3, avec un choix provisoire dans le mode 1 |
| N6 | Mode 2, note fausse | Chaque note fausse compte comme une réponse fausse (score, série, statistiques) ; la question reste posée jusqu'à la bonne note |
| N7 | Mise en veille de l'écran | Empêchée tant que le micro écoute (mode 2, puis accordeur) ; pas en mode 1, où l'on touche l'écran |
| N8 | Choix provisoires des modes (phase 5) | La notation passe dans l'écran Réglages ; « afficher les notes » et « afficher la case » restent aussi au-dessus de la question |
| N9 | Retour sonore | Un seul réglage : bip quand la note du mode 2 ou la corde de l'accordeur est juste |
| N10 | Réinitialiser la progression | Efface niveau, scores et statistiques, garde les réglages ; l'import demande aussi une confirmation |
| N11 | Passage de niveau | 80 % sur les 20 (ou 30) dernières réponses au niveau atteint ; une mauvaise série ancienne ne pénalise plus |
| N12 | Choix du niveau après la phase 6 | Niveaux débloqués seulement ; les niveaux inférieurs servent d'entraînement et ne font pas progresser |
| N13 | Modes 1 et 2 | Indépendants : niveau atteint et décompte séparés par mode (schéma de données version 2) |
| N14 | Tirage pondéré | Poids = 1 + 3 × taux d'erreur lissé, (erreurs + 1) / (tentatives + 2), par position et par mode |

## Décisions du 31/10/2026

Demande de l'utilisateur, après sa session du mode 1 du 30/10 (export analysé dans [`app/resultats/README.md`](../app/resultats/README.md)) : le mode 1 fonctionne, mais il n'est pas assez prenant et ne fait pas assez répéter chaque note ; reprendre le fonctionnement du POC « Notes qui tombent » dans le mode 1, au toucher. Spécification version 3.0, §5.1.

| # | Question | Décision |
|---|---|---|
| N15 | Place du jeu | Il remplace entièrement le quiz du mode 1 ; le mode 2 garde ses 7 niveaux |
| N16 | Notes à vide au toucher (avec la corde, la réponse serait toujours la case 0) | Nom seul : « Mi (E) · à vide », toute corde à vide de ce nom est acceptée ; les autres notes donnent le nom et la corde |
| N17 | Point de départ | Les cordes à vide (niveau 1 du jeu) ; les statistiques existantes sont gardées |
| N18 | Ajouts au jeu du POC | Records (meilleur score, plus haut niveau) et journal exportable des parties ; pas de bip |
| N19 | Réglages du jeu | Valeurs par défaut du mode progressif du POC (§16.5), sans réglage à l'écran ; à ajuster d'après les journaux |
| N20 | Réglage « Afficher les notes » | Retiré : il donnerait la réponse du jeu (schéma version 3) |
| N21 | Difficulté du mode 1 (demande du 31/10/2026, après le premier journal du jeu) | Au choix sur l'écran de départ : facile (réussite du niveau 60 %), normal (80 %, défaut), difficile (90 %), hardcore |
| N22 | Hardcore : « aucune erreur sur 5 répétitions de notes » | Chaque note du niveau : au moins 5 essais, les 5 derniers justes du premier coup et en 1,5 s au plus depuis la note précédente ; le plafond de vitesse reste exigé |
| N23 | Records et points selon la difficulté | Records par difficulté ; mêmes points ; niveau et notes atteints communs |

## Décisions du 31/10/2026 (soir)

Après les journaux de 21 h 05 et 21 h 09 (`app/resultats/README.md`) : le hardcore ne progresse pas, le facile n'est pas assez facile. Spécification version 3.2, §5.1.

| # | Question | Décision |
|---|---|---|
| N24 | Hardcore : 195 essais sans passer le niveau 1, car les 5 derniers essais de chaque note devaient être propres au même moment | Note acquise : 5 réponses de suite justes du premier coup en 1,5 s au plus, à un moment de la partie ; elle le reste. Remplace N22 |
| N25 | Facile : le seuil du niveau (60 %) ne bloquait jamais ; une note faible bloquait le niveau 5 pendant 153 essais | Réussite minimale de chaque note à 40 % en facile, et la bonne case s'allume dès la 1re case fausse |
| N26 | Voir ce qui manque pour passer | Compteur « Notes » (validées / total) pendant la partie ; notes « à travailler » en fin de partie |
| N27 | Confusions répétées (Ré et Sol à vide) | Une note ratée revient 3 tirages plus tard, dans toutes les difficultés |
| N28 | Passage de niveau (demande de l'utilisateur) | Bouton « Continuer au niveau N » au lieu de la pause de 6 s ; au clic, le bilan disparaît et le compte à rebours de 3 s du départ se lance ; les nouvelles notes sont montrées avec la bulle des notes qui tombent, sur leur case, jusqu'à la première note (version 3.3) |
| N29 | Rapidité d'un essai (demande de l'utilisateur) | Délai entre le moment où la note est demandée et la bonne réponse, seul (1 jusqu'à 1,5 s, 0 à 6 s) ; le temps passé à l'écran avant d'être demandée ne compte plus. Rejeu des journaux : même score moyen (0,898), passages inchangés sauf le niveau 5 de la partie 3 en facile (82 → 64 essais) et le niveau 1 de la partie 1 en difficile (21 essais → pas de passage) (version 3.4) |

## Décisions du 01/11/2026

Demande de l'utilisateur : en facile, seulement des notes naturelles. Spécification version 3.5, §5.1 et §6.

| # | Question | Décision |
|---|---|---|
| N30 | Notes tirées en facile | Notes naturelles seulement : aucune note altérée n'est ajoutée au passage de niveau ; les niveaux 2 à 4 ne changent pas, le niveau 5 ajoute Si (corde 3, case 4) au lieu de La# (corde 5, case 1), le niveau 15 a les 48 notes naturelles (`NATURELLES_SEULES`) |
| N31 | Niveau commun aux difficultés (N23) alors que le facile suit un autre ordre (choix de l'utilisateur) | Un niveau et des notes par difficulté (schéma version 4). Migration : le niveau commun va au normal, au difficile et au hardcore ; le facile le garde s'il n'a que des notes naturelles, sinon il repart aux cordes à vide. « Recommencer » ne touche que la difficulté choisie. Remplace la fin de N23 |

## Décisions du 01/11/2026 (soir)

Après le journal de 23 h 51 (`app/resultats/README.md`) : la différence entre les difficultés n'est pas assez marquée, le hardcore n'avance pas. Spécification version 3.6, §5.1.

| # | Question | Décision |
|---|---|---|
| N32 | Facile, normal et difficile passaient chaque niveau au même essai (le minimum de 3 essais par note décidait ; réussite du niveau de 93 à 100 % au passage, au-dessus de tous les seuils) | Réglages par difficulté (`REGLAGES_DIFFICULTE`) : vitesse (chute au niveau 1 en 15 s, 10 s, 7,5 s ; montée de 3, 5, 7 % par niveau), essais minimum par note (2, 3, 4 ; 5 en hardcore), rapidité (1 jusqu'à 2,5 s, 1,5 s, 1 s ; 0 à 8 s, 6 s, 4 s ; hardcore comme normal). Le normal ne change pas. Non retenu : erreurs tolérées selon la difficulté |
| N33 | Hardcore bloqué au niveau 4 : une note propre et rapide 38 % du temps ne fait presque jamais 5 de suite, et elle était tirée moins souvent que les notes déjà acquises | Note acquise avec 4 réponses propres sur 5 essais de suite (`ACQUISE`), à la place des 5 de suite de N24 ; poids de tirage maximal pour une note pas encore acquise. Rejeu : niveaux 1 à 4 aux essais 33, 40, 95 et 318 (au lieu de 59, 51, 112 et jamais). Non retenu : notes acquises gardées d'une partie à l'autre |

## Décisions du 02/11/2026

Captures et question de l'utilisateur : bilan du passage de niveau qui cache les nouvelles notes, puis coupé (N34, N35), écran de pause (N36), réussite des notes au passage de niveau (N37). Spécification versions 3.7 à 3.10, §5.1.

| # | Question | Décision |
|---|---|---|
| N34 | Le bilan, sous le manche, cachait les nouvelles notes des cases 6 et 7 : le manche se resserrait pour lui faire place, mais à partir de 8 cases, avec des cases d'au moins 44 px, il ne le pouvait plus assez et passait sous le cadre | Cadre « volant » posé sur le manche, au-dessus ou en dessous des nouvelles notes, du côté qui laisse le plus de cases (`placeLibre` de `MancheJeu.svelte`) ; il se resserre s'il manque de place (nouvelles notes sur une ligne, puis titre, vitesse max et bouton, enfin titre et bouton). Le manche garde sa taille pendant le bilan |
| N35 | Capture du passage du niveau 5 au niveau 6 : nouvelles notes sur les cases 1 et 4 du manche de 6 cases ; le cadre, posé sur la seule case 0, était coupé et défilait | À la demande de l'utilisateur, le cadre ne liste plus les nouvelles notes, dans tous les cas : elles sont sur le manche (liste gardée pour les lecteurs d'écran). Il se pose dans la plus longue bande de cases sans nouvelle note, entre elles comprises (ici les cases 2 et 3) : au moins 2 cases à chaque niveau de la progression (simulation des niveaux en normal et en facile). Version 3.8 |
| N36 | Capture de l'écran de pause : il ne couvre que le manche ; « Reprendre » en texte ; bouton « Arrêter » toujours visible pendant le jeu | Écran de pause en plein écran, avec le score et la progression (niveau, difficulté, notes validées, réussite, vitesse). Pictos choisis par l'utilisateur : lecture ▶ (reprendre) et stop ■ (arrêter), en SVG, dans de grands boutons ronds (autres choix proposés : croix, drapeau, sortie). Plus de bouton « Arrêter » pendant le jeu ; arrêt depuis la pause, ou depuis le bilan d'un niveau (picto stop, choix de l'utilisateur). Pause possible dès le compte à rebours du départ, pour annuler. Version 3.9 |
| N37 | Question de l'utilisateur : la réussite des notes est-elle remise à zéro au passage de niveau ? Non : les essais de la partie comptaient, une note validée le restait (le niveau 2 commençait à 6/9), une note acquise en hardcore aussi | À la demande de l'utilisateur, essais, réussites et notes acquises repartent de zéro à chaque passage ; toutes les notes du niveau sont à valider de nouveau, avec les mêmes règles (choix de l'utilisateur, aussi en hardcore). Les niveaux s'allongent : en normal, au moins 3 essais par note du niveau (18, 27, 45, 72 essais aux niveaux 1, 2, 4, 7). Rejeu dans `app/resultats/README.md`. Version 3.10 |

## Décisions du 30/12/2026

Demande de l'utilisateur : un apprentissage plus ludique et plus prenant. Trois POC de jeux réalisés (`poc-jeux/`), puis « les 3 jeux sont super. ta proposition est acceptée ». Spécification version 4.0, §5.1.

| # | Question | Décision |
|---|---|---|
| N38 | Que faire des trois jeux ? | Proposition acceptée par l'utilisateur : le duel devient le jeu principal du mode 1, la course et les constellations le complètent |
| N39 | Que devient « Notes qui tombent » ? | Choix de rédaction, à valider : gardé en bas de l'accueil du mode 1, avec ses niveaux, records et journal |
| N40 | Quelles réponses comptent dans les statistiques du mode 1 ? | Choix de rédaction, à valider : celles du duel seulement, même exercice que « Notes qui tombent » (nom → case). La course et les constellations ont leur mémoire et le journal |
| N41 | « Ajoute l'installation du site sur le téléphone » | Site installable depuis Chrome (manifeste, icônes, bouton sur l'accueil et dans les réglages), spécification version 4.1, §7. Choix de rédaction, à valider : l'application s'ouvre aussi sans réseau, sans les POC ; service worker écrit à la main, sans dépendance |
| N42 | « Je voudrais que la page d'accueil du site soit la nouvelle page du mode 1 » ; l'ancien accueil et l'ancien mode 1 sur une autre page, documentée uniquement dans le README, gardée pour l'historique et les tests | Fait après un POC validé par l'utilisateur, spécification version 4.2. Disposition validée avec le POC : mode 2 et accordeur sous les jeux, statistiques sous la carte « Ton manche », réglages en haut à droite. « Notes qui tombent » quitte la page des jeux (remplace N39) |

Langue et statistiques de visite (01/01/2027), spécification version 4.4, §7.

| # | Question | Décision |
|---|---|---|
| N43 | « Fais en sorte que le site soit en anglais pour les utilisateurs non francophones » | Langue du navigateur tant que rien n'a été choisi avec le bouton FR / EN : la première des deux dans sa liste, l'anglais sinon. Le POC du bouton démarrait toujours en français |
| N44 | « Ajoute la langue de l'interface dans les statistiques » | Événement GoatCounter `interface-fr` ou `interface-en` à l'ouverture du site |
| N45 | Comment relier les étoiles d'une constellation ? | Proposition acceptée par l'utilisateur sur dessins, spécification version 4.5 : formes d'octave en trait plein et mêmes hauteurs en pointillé, plutôt qu'un trait du grave à l'aigu ; à la fin, les étoiles sonnent du grave à l'aigu et celle qui sonne brille plus fort |
