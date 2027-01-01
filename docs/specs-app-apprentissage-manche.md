# Spécifications de l'application d'apprentissage du manche

Document destiné à Claude Code. Il décrit l'application à construire à partir du POC validé. Lire l'intégralité avant de commencer.

**Version 4.5** (01/01/2027) : les constellations sont reliées par octaves et mêmes hauteurs, et sonnent du grave à l'aigu (§5.1). Version 4.4 (01/01/2027) : le site s'ouvre en anglais pour les navigateurs non francophones ; compteur de visites, avec la langue de l'interface (§7). Version 4.3 (01/01/2027) : les boss du duel jouent une mélodie connue, à reprendre dans toutes les zones déjà apprises (§5.1). Version 4.2 (30/12/2026) : la page d'accueil est celle des trois jeux ; l'ancien accueil et « Notes qui tombent » passent sur une page à part (§5.1, §7). Version 4.1 (30/12/2026) : le site s'installe sur le téléphone et s'ouvre sans réseau (§7, « Installation »). Version 4.0 (30/12/2026) : le mode 1 s'ouvre sur trois jeux repris du POC `poc-jeux/` : le duel, jeu principal, la course et les constellations ; « Notes qui tombent » y reste accessible (§5.1) ; schéma de données version 5 (§6). Version 3.10 (02/11/2026) : essais, réussites et notes acquises remis à zéro à chaque passage de niveau ; toutes les notes du niveau sont à valider de nouveau (§5.1). Version 3.9 (02/11/2026) : écran de pause en plein écran avec le score et la progression, pictos lecture ▶ (reprendre) et stop ■ (arrêter) ; plus de bouton « Arrêter » pendant le jeu, arrêt depuis la pause ou le bilan d'un niveau (§5.1). Version 3.8 (02/11/2026) : le bilan du passage de niveau ne liste plus les nouvelles notes (elles sont sur le manche) et se pose dans la plus longue bande de cases sans nouvelle note, entre elles comprises (§5.1). Version 3.7 (02/11/2026) : au passage de niveau, bilan posé sur le manche du côté que les nouvelles notes laissent libre, sans les cacher ; le manche garde sa taille (§5.1). Version 3.6 (01/11/2026) : difficultés distinguées par la vitesse, les essais par note et la rapidité exigée ; hardcore en « 4 sur 5 » avec priorité de tirage aux notes non acquises (§5.1), après le journal du 01/11 (`app/resultats/README.md`). Version 3.5 (01/11/2026) : en facile, seulement des notes naturelles ; un niveau et des notes par difficulté (§5.1), schéma de données version 4 (§6). Version 3.4 (31/10/2026) : rapidité d'un essai mesurée du moment où la note est demandée à la bonne réponse, sans le temps passé à l'écran avant (§5.1). Version 3.3 (31/10/2026) : passage de niveau avec un bouton « Continuer au niveau N » au lieu de la pause de 6 s, nouvelles notes montrées en bulles sur leur case, puis le compte à rebours du départ (§5.1). Version 3.2 (31/10/2026) : hardcore en « note acquise », facile à 40 % par note avec la bonne case montrée après une erreur, notes validées visibles, note ratée qui revient (§5.1), après les journaux du 31/10 (`app/resultats/README.md`). Version 3.1 (31/10/2026) : choix de la difficulté du mode 1 (facile, normal, difficile, hardcore) et records par difficulté (§5.1, §6), après le premier journal du jeu (`app/resultats/README.md`). Version 3.0 (31/10/2026) : le mode 1 devient le jeu « Notes qui tombent » au toucher, repris du mode progressif du POC `poc-chute/` (§5.1), à la demande de l'utilisateur après sa session du 30/10 (export analysé dans [`app/resultats/README.md`](../app/resultats/README.md)) ; schéma de données version 3 (§6). Version 2.7 : mise en cohérence avec les résultats du POC (version 2), points à confirmer tranchés le 26/10/2026 (toutes les propositions acceptées, interface en Svelte, version 2.1), réglage de notation des notes le 27/10/2026 (version 2.2), sept niveaux (notes naturelles ou toutes les notes pour les cases 0 à 7 et 0 à 12) le même jour (version 2.3), plage du mode 2 étendue aux cases 0 à 12 après le scénario 6 du POC (version 2.4), comptage des notes fausses du mode 2 (version 2.5), précisions de la phase 5 sur les réglages (version 2.6), puis niveaux par mode, passage sur les dernières réponses et tirage pondéré (phase 6, version 2.7). Les changements et leur justification sont dans [`revue-specs-app.md`](revue-specs-app.md).

Dépôt GitHub : `gnatali/fretmap` (existant, avec le POC dans `poc-guitare/`).

---

## 1. Contexte

Le POC a validé la détection de hauteur dans le navigateur sur **Android avec une guitare acoustique** (décision Go, voir [`poc-guitare/SYNTHESE.md`](../poc-guitare/SYNTHESE.md)). Il reste à construire l'application d'apprentissage autour de cette base.

L'application aide à apprendre les notes du manche de guitare, avec trois fonctions :

- **Mode 1 (sans guitare)** : un manche virtuel est affiché. L'utilisateur doit toucher la case où se trouve une note demandée.
- **Mode 2 (avec guitare)** : l'application demande une note. L'utilisateur la joue, le micro identifie le son, et la note est validée ou refusée.
- **Accordeur** : aide à accorder les six cordes, réutilisé depuis le POC.

L'objectif pédagogique est la mémorisation des notes case par case, pas seulement la reconnaissance d'une note jouée.

---

## 2. Périmètre

### Inclus (version 1)
- Mode 1 : manche virtuel (cases 0 à 12), quiz, score, série de bonnes réponses
- Mode 2 : détection de la note jouée et validation, cases 0 à 12 (E2 à E5), plage validée par le scénario 6 du POC
- Accordeur (accordages standard, drop D, demi-ton plus bas, DADGAD)
- Niveaux de difficulté (voir 5.4), les mêmes dans les deux modes, avec un avancement séparé par mode
- Progression sauvegardée localement (`localStorage`)
- Interface en français, responsive, utilisable au pouce sur téléphone
- Déploiement statique sur GitHub Pages en HTTPS

### Exclu (hors version 1)
- Comptes utilisateurs et synchronisation en ligne
- Backend ou base de données
- Accords, notes multiples, harmoniques étendues
- Mode multijoueur ou classement
- Application native (iOS, Android) : la version web suffit pour la v1
- Compatibilité iOS Safari (à évaluer ensuite, les autorisations audio y sont plus strictes ; non testée dans le POC)
- Guitare électrique : non testée dans le POC, hors périmètre de validation
- Mode 2 sur ordinateur : il peut fonctionner, mais n'est pas validé (le POC n'a testé qu'un téléphone Android)
- Notes au-delà de E5 (cases 13 et plus)

---

## 3. Contraintes issues du POC

Ces points sont des acquis du POC et ne doivent pas être remis en cause sans raison (nouvelle mesure).

- **Plateforme de référence** : Android, navigateur Chrome (confirmé par l'utilisateur ; les journaux du POC n'enregistrent pas le navigateur). Tester en priorité sur ce couple, micro intégré du téléphone.
- **Instrument de référence** : guitare acoustique, jouée seule, une corde à la fois.
- **Micro** : désactiver `echoCancellation`, `noiseSuppression` et `autoGainControl` dans `getUserMedia`, et vérifier dans les réglages effectifs de la piste que c'est bien le cas.
- **Démarrage audio** : l'`AudioContext` est créé uniquement après un clic utilisateur (bouton « Démarrer »), avant toute opération asynchrone.
- **HTTPS** : requis pour le micro. GitHub Pages le fournit.

**Valeurs validées par le POC** (source : `poc-guitare/SYNTHESE.md` et les constantes de `poc-guitare/src/`) :

| Paramètre | Valeur | Constante du POC |
|---|---|---|
| Fenêtre d'analyse | 4096 échantillons (85 ms à 48 kHz) ; 2048 en réserve si la latence augmente | `TAILLE_FENETRE` |
| Clarté minimale | 0,9 (filtre appliqué après pitchy ; `clarityThreshold` de pitchy est la constante k de McLeod, pas ce filtre) | `CLARTE_MIN_DEFAUT` |
| Plage acceptée | 70 à 1400 Hz | `FREQ_MIN_HZ`, `FREQ_MAX_HZ` |
| Lissage | médiane de 5 mesures, vidé à chaque attaque et en silence | `TAILLE_LISSAGE` |
| Stabilité | 100 ms sur le même demi-ton | `DUREE_STABILITE_MS` |
| Détection d'attaque | passage au-dessus du seuil, ou hausse de 6 dB en 100 ms ; 150 ms entre deux attaques | `HAUSSE_ATTAQUE_DB`, `FENETRE_ATTAQUE_MS`, `REFRACTAIRE_ATTAQUE_MS` |
| Tolérance d'octave | une mesure à 1 ou 2 octaves (±50 cents) de la note en cours lui est ramenée, tant qu'aucune nouvelle attaque n'a lieu ; activée en permanence | `TOLERANCE_OCTAVE_CENTS`, `OCTAVES_TOLERANCE` |
| Seuil de silence | bruit ambiant mesuré pendant 2 s + 10 dB ; −45 dBFS par défaut | `DUREE_CALIBRAGE_MS`, `MARGE_CALIBRAGE_DB`, `SEUIL_SILENCE_DBFS_DEFAUT` |
| Non-détection | attaque sans note stable au bout de 1,5 s | `DELAI_NON_DETECTION_MS` |
| Accordeur | vert à ±5 cents, orange à ±15 ; « juste » après 300 ms ; aiguille de −50 à +50 cents | `TOLERANCE_JUSTE_CENTS`, `TOLERANCE_PROCHE_CENTS`, `DUREE_JUSTE_MS` |
| Référence A4 | 430 à 450 Hz, 440 par défaut | `A4_MIN_HZ`, `A4_MAX_HZ` |

**Performances mesurées** (guitare acoustique, téléphone Android) : écart moyen 3,0 cents sur cordes à vide ; 96,9 % de bonnes notes de E2 à E5 ; latence médiane de 183 à 200 ms, 269 notes sur 271 sous 300 ms (maximum 333 ms) ; aucune fausse note sur 30 s de silence ; 98 % en bruit de fond et 100 % en jeu naturel.

---

## 4. Stack technique

| Élément | Choix |
|---|---|
| Langage | TypeScript |
| Build | Vite |
| Interface | Svelte, sans SvelteKit (site statique, routage simple entre écrans), avec `@sveltejs/vite-plugin-svelte` ; dernière version stable, vérifiée en phase 1 |
| Audio | Web Audio API, `pitchy` pour la détection (comme dans le POC) |
| Tests unitaires | Vitest, avec le plugin Svelte pour les composants |
| Tests end-to-end | Playwright : écrans principaux et mode 1 ; mode 2 avec un micro simulé par fichier audio (voir 10) |
| Lint et format | ESLint (`eslint-plugin-svelte`) et Prettier (`prettier-plugin-svelte`) |
| Déploiement | GitHub Actions vers GitHub Pages |
| Stockage | `localStorage` (progression, réglages) |

Pas de backend, pas de framework lourd, pas de service tiers.

---

## 5. Fonctionnalités

### 5.1 Mode 1 : trois jeux, et « Notes qui tombent »

#### Les trois jeux (version 4.0)

Repris du POC [`poc-jeux/`](../poc-jeux/README.md), acceptés par l'utilisateur le 30/12/2026. Code : `src/jeux/`. Règles et valeurs à régler : README du POC ; ce qui suit est propre à l'application.

- **Page d'accueil du site** (version 4.2) : rang et points, série de jours, défi du jour, une affiche par jeu, « Avec ta guitare » (mode 2 et accordeur), la carte « Ton manche » et les statistiques, l'installation et l'export du journal ; son et réglages en haut à droite.
- **Les Gardiens du manche** (duel), **jeu principal** : un monstre demande une note sur une corde, on touche sa case. 12 combats en 3 mondes (cases 0 à 4, 5 à 8, 9 à 12), en notes naturelles ou avec les dièses.
- **Boss du duel** (version 4.3, demande de l'utilisateur du 01/01/2027, règle « couplet et refrain » choisie parmi trois) : à la fin de chaque monde, il remplace les suites de 3 notes au hasard du POC. Code : `duel/boss.ts` (règles), `duel/melodies.ts` (airs et étapes).
  - Airs, libres de droits et contrôlés sur partition : l'Ode à la joie (Ampli-gueule, cases 0 à 4), la 5e symphonie de Beethoven (Grosse Caisse, cases 0 à 8), « Dans l'antre du roi de la montagne » de Grieg (le Maestro, cases 0 à 12). Avec les dièses, les phrases sont transposées, et le Maestro joue aussi la première phrase de Grieg. L'air de Tetris est écarté (marque sonore dans les jeux vidéo).
  - Entrée : le boss joue le début de l'air (bouton « Passer »). **Refrain** : une phrase à reprendre note par note, nom et corde affichés, sans rythme imposé. **Couplet** : 2 à 7 notes isolées, hors de la mélodie, les moins bien sues d'abord. Chaque étape a sa zone de 4 ou 5 cases ; le manche affiché change avec elle.
  - Les notes répétées d'un air se jouent d'une seule touche. Chaque note a son temps (60 % du délai du combat : 5,4 s, 5,1 s, 4,8 s), réduit de 20 % par erreur ; aide après deux erreurs. Temps écoulé : un cœur perdu, on reprend à la note manquée.
  - La vie du boss suit l'avancée de l'air : 1 par note, 4 de plus par phrase finie. Une réponse rapide rapporte 5 points, pas de dégâts. Une phrase sans faute rend un cœur perdu. Étoiles du duel, comptées sur les coups reçus (un cœur regagné n'efface pas le coup). À la victoire, l'air entier est rejoué en rythme.
  - Journal : ces parties ont le réglage `melodie: true`.
- **Néon Drive** (course) : une case s'allume, on choisit le nom de sa note.
- **Ciel de cordes** (constellations) : une note, toutes ses positions à trouver.
  - **Tracé** (version 4.5, demande de l'utilisateur du 01/01/2027, à la place du chemin de proche en proche du POC), à la réussite et dans l'album : trait plein entre deux positions à une octave (2 cordes plus loin, 2 ou 3 cases plus bas à l'écran), pointillé entre deux positions de même hauteur sur deux cordes voisines. Ces liens relient toutes les étoiles des 12 notes (testé). Une ligne sous le manche en donne le sens.
  - **Passage final** : une fois les liens tracés (0,9 s), les étoiles sonnent une par une, toutes les 0,42 s, du grave à l'aigu (à hauteur égale, de la corde grave vers la corde aiguë) ; celle qui sonne brille plus fort, les autres baissent. Le bilan vient ensuite, 4,2 à 5,1 s après la dernière étoile trouvée.
- **Mémoire par position**, gardée d'un jour à l'autre et propre à chaque exercice (placer, nommer, repérer) : les notes fragiles ou à revoir sont tirées plus souvent.
- **Statistiques** : chaque réponse du duel compte dans le mode 1 (même exercice : nom → case). Un temps écoulé compte comme une erreur. La course et les constellations n'y comptent pas.
- **Notation** : le réglage s'applique aux trois jeux ; aux places étroites, le nom principal seul (« Do », ou « C » en anglo-saxonne).
- **Journal** : chaque réponse de chaque partie, même quittée avant la fin (`resume` nul) : position, note, juste ou non, temps depuis la demande (ou la dernière erreur), réponse donnée. Les 100 dernières parties, clé `fretmap.journal-jeux.v1`, export `journal-jeux-*.json` (format `fretmap-jeux-journal`), hors de l'export de la progression.
- **Affichage** : chaque jeu a ses couleurs et sa police, les mêmes en clair et en sombre.
- Suite possible, non commencée : le duel joué à la guitare, au micro.

#### « Notes qui tombent » au toucher

Jeu du mode 1 jusqu'à la version 3.10, gardé avec ses niveaux, records et journal. Depuis la version 4.2, il ne s'ouvre que depuis l'ancienne page d'accueil (adresse dans le README du dépôt), gardée pour l'historique et les tests, sans lien depuis le site. Dans cette partie, « le mode 1 » désigne ce jeu.

Version 3.0. Le quiz du mode 1 (une question, 1 s d'attente, 7 niveaux) n'était pas assez prenant et ne faisait pas assez répéter chaque note : 104 réponses sur 29 positions, environ 2 essais par position hors cordes à vide (`app/resultats/README.md`). Il est remplacé par le **mode progressif du POC « Notes qui tombent »** ([`specs-poc-chute.md`](specs-poc-chute.md) §16), joué en touchant la case au lieu de jouer la note à la guitare. Code : `src/jeu/` (copié de `poc-chute/src/jeu/`, puis adapté au toucher : `partie.ts`).

**Règles reprises du POC (§16, valeurs par défaut de §16.5, sans réglage à l'écran)**
- Manche vertical, cordes en colonnes (corde 6 à gauche), cases 0 à 5, puis 7, puis 12 selon les notes du niveau (POC §6.2). Les notes descendent dans la colonne de leur corde ; la plus basse est la note attendue.
- Niveau 1 : les 6 cordes à vide. À chaque niveau validé, 3 notes s'ajoutent, de difficulté proche de la moyenne du niveau (case, + 3 cases pour une note altérée). En facile, seulement des notes naturelles (version 3.5) : le niveau 15 a les 48 notes naturelles des cases 0 à 12, puis plus rien ne s'ajoute (« Toutes les notes naturelles du manche sont validées ! ») ; dans les autres difficultés, les notes altérées arrivent au niveau 5 et le manche est complet au niveau 25.
- Vitesse 0 au départ (note immobile), puis elle monte avec la réussite, sans dépasser le plafond du niveau (selon la difficulté : en normal, 30 % de la vitesse max au niveau 1, + 5 % par niveau ; vitesse max : 3 s de chute) ; chaque erreur la fait baisser.
- Tirage : poids 1 + 3 × (1 − réussite) ; poids maximal tant qu'une note n'a pas ses essais minimum (et, en hardcore, tant qu'elle n'est pas acquise : version 3.6) ; un nom de note ne revient qu'après 2 notes d'un autre nom.
- Réussite d'une note : moyenne des scores d'essai de ses 5 derniers essais. Score d'essai = justesse × (0,5 + 0,5 × rapidité) ; justesse : 1 du premier coup, 0,5 après une case fausse, 0,25 après deux, 0 pour une note perdue ou ratée.
- **Rapidité** (version 3.4, demande de l'utilisateur du 31/10/2026) : le délai entre le moment où la note est demandée (elle devient la note attendue : la précédente vient d'être jouée, ou elle apparaît sur un écran vide) et la bonne réponse ; en normal, 1 jusqu'à 1,5 s, 0 à partir de 6 s, une droite entre les deux (`delaiNoteBonMs`, `delaiNoteLentMs` ; selon la difficulté depuis la version 3.6). Le temps où la note était déjà à l'écran sans être demandée (la note précédente pas encore jouée) ne compte pas. Avant : moyenne avec la rapidité depuis l'apparition de la note (1 jusqu'à 2 s, 0 à 10 s), règle du POC. Passage de niveau (en normal) : chaque note a 3 essais et 60 % de réussite, le niveau 80 %, et la vitesse a atteint le plafond. Ces conditions portent sur les essais du niveau en cours : depuis la version 3.10 (demande de l'utilisateur du 02/11/2026), au passage, les essais, les réussites et les notes acquises du hardcore repartent de zéro, et toutes les notes du niveau, anciennes comme nouvelles, sont à valider de nouveau avec les mêmes règles (choix de l'utilisateur) ; le compteur des notes validées repart de 0. Avant, une note validée le restait (le niveau 2 commençait à 6/9). Au passage (version 3.3, demande de l'utilisateur du 31/10/2026) : le jeu s'arrête ; sur le manche, chaque nouvelle note est montrée avec la bulle des notes qui tombent, posée sur sa case. Un cadre donne le bilan (« Niveau N validé ! +bonus », vitesse max du niveau) et le bouton « Continuer au niveau N+1 » ; depuis la version 3.8 (demande de l'utilisateur du 02/11/2026), il ne liste plus les nouvelles notes, montrées sur le manche (la liste reste lue par les lecteurs d'écran). Depuis la version 3.7 (demande de l'utilisateur du 02/11/2026), ce cadre est posé sur le manche sans jamais cacher de nouvelle note, et le manche garde sa taille ; depuis la version 3.8, dans la plus longue bande de cases sans nouvelle note, au-dessus, en dessous ou entre elles (en 3.7 : au-dessus ou en dessous seulement, d'où un cadre coupé sur la seule case 0 quand les nouvelles notes étaient sur les cases 1 et 4). S'il manque de place, il se resserre, puis ne garde que le titre et le bouton (la vitesse max reste lue par les lecteurs d'écran). Jusqu'à la version 3.6, le cadre était sous le manche, qui se resserrait pour lui faire place : à partir du manche de 8 cases, avec des cases d'au moins 44 px, il ne pouvait plus se resserrer assez et le cadre cachait les nouvelles notes. Au clic, le cadre disparaît et le compte à rebours de 3 s du départ se lance, sur le manche visible, avec les bulles ; elles disparaissent quand la première note du niveau apparaît, immobile (vitesse 0). Avant : pause de 6 s, nouvelles notes entourées.
- Points : 100 × score d'essai × (1 + vitesse) × multiplicateur de série (×2 à 10 notes justes d'affilée, jusqu'à ×4) ; −50 par case fausse ; −150 pour une note perdue ou ratée ; + 500 × niveau au passage.
- Pause (bouton ou touche P), pause automatique quand l'onglet passe en arrière-plan ; compte à rebours de 3 s au départ et à la reprise. Depuis la version 3.9 (demande de l'utilisateur du 02/11/2026), l'écran de pause couvre tout l'écran (le manche reste masqué, compte à rebours de reprise compris) et reprend le score (×multiplicateur), le niveau et la difficulté, les notes validées du niveau (avec une barre), la réussite et la vitesse ; deux grands boutons ronds à picto : lecture ▶ (reprendre, plein) et stop ■ (arrêter, en contour), au choix de l'utilisateur parmi lecture et stop, croix, drapeau ou sortie. Il n'y a plus de bouton « Arrêter » pendant le jeu : on arrête depuis la pause, ou depuis le bilan d'un niveau (picto stop à côté de « Continuer »). La pause est possible dès le compte à rebours du départ ; s'arrêter alors ramène au départ sans rien enregistrer.

**Différences du toucher**
- On touche la case : toute case de la corde demandée qui donne la note est acceptée (corde à vide et case 12, par exemple).
- **Corde à vide : nom seul** (choix du 31/10/2026). Une note en case 0 ne donne pas la corde, qui serait la réponse : « Mi (E) · à vide » tombe au centre du manche, et toute corde à vide de ce nom est acceptée (Mi : cordes 6 et 1). L'essai compte pour la position tirée. Les autres notes donnent le nom et la corde ; la case est à trouver.
- Case fausse : −50, série cassée, ralentissement, la note reste à jouer ; à la 3e case fausse, la note est perdue (−150). Après une note perdue ou ratée, la bonne case est entourée 1,5 s.
- Pas de micro, pas de calibrage, pas de mode simulation.

**Difficulté** (version 3.1, choix de l'utilisateur du 31/10/2026 ; `jeu/niveauxDifficulte.ts`)
- Choisie sur l'écran de départ, enregistrée ; elle change la vitesse, les essais par note, la rapidité exigée et la condition de passage de niveau (version 3.6, `REGLAGES_DIFFICULTE`), ainsi que l'aide et les notes tirées en facile. Le niveau passe quand **chaque note est validée**, que la réussite du niveau atteint son seuil et que la vitesse a atteint le plafond du niveau :

| Difficulté | Notes tirées | Vitesse : chute au niveau 1, montée par niveau | Note validée | Rapidité : 1 jusqu'à, 0 à | Réussite du niveau | Aide |
|---|---|---|---|---|---|---|
| Facile | Naturelles seulement (version 3.5, `NATURELLES_SEULES`) | 15 s (plafond 20 %), + 3 % | 2 essais, réussite ≥ 40 % (version 3.2) | 2,5 s, 8 s | ≥ 60 % | La bonne case s'allume dès la 1re case fausse, jusqu'au résultat de la note (version 3.2) |
| Normal (défaut) | Toutes | 10 s (30 %), + 5 % (le POC) | 3 essais, réussite ≥ 60 % (le POC) | 1,5 s, 6 s | ≥ 80 % | Après une note perdue ou ratée |
| Difficile | Toutes | 7,5 s (40 %), + 7 % | 4 essais, réussite ≥ 60 % | 1 s, 4 s | ≥ 90 % | Après une note perdue ou ratée |
| Hardcore | Toutes ; une note pas encore acquise a le poids de tirage maximal (version 3.6) | 7,5 s (40 %), + 7 % | 5 essais, réussite ≥ 60 %, et **acquise** : 4 réponses justes du premier coup et en 1,5 s au plus, sur 5 essais de suite de la note, à un moment du niveau ; elle le reste jusqu'au passage, puis repart de zéro au niveau suivant (version 3.10 ; de la version 3.2 à la 3.9, elle le restait aux niveaux suivants) (version 3.6, `ACQUISE` ; `delaiNoteBonMs`) | 1,5 s, 6 s | ≥ 80 % | Après une note perdue ou ratée |

- Version 3.6 (journal du 01/11, `app/resultats/README.md`) : avec les seuils seuls, facile, normal et difficile faisaient passer chaque niveau au même essai (le minimum de 3 essais par note décidait ; réussite du niveau de 93 à 100 % au passage). La vitesse, les essais par note et la rapidité exigée les distinguent désormais ; le normal ne change pas.
- En version 3.1, le hardcore demandait les 5 derniers essais de chaque note sans faute au même moment : le niveau 1 n'est jamais passé en 195 essais (journal du 31/10). D'où la note acquise (version 3.2), d'abord jouée 5 fois de suite : le hardcore est resté bloqué au niveau 4 (journal du 01/11 : une note propre et rapide 38 % du temps, environ 200 essais de cette note pour en enchaîner 5, et tirée moins souvent que les notes déjà acquises). D'où « 4 sur 5 » et la priorité de tirage (version 3.6).
- Les points ne changent pas.
- **Chaque difficulté a son niveau et ses notes** (version 3.5, choix de l'utilisateur du 01/11/2026 ; avant, ils étaient communs) : le facile, aux notes naturelles seulement, ne suit pas le même ordre que les autres à partir du niveau 5. L'accueil et les statistiques donnent le niveau de la difficulté choisie.

**Progression et répétition** (version 3.2, toutes les difficultés)
- Pendant la partie, le compteur « Notes » donne les notes validées sur le nombre de notes du niveau (« 4/6 »). En fin de partie, les notes non validées sont marquées « à travailler » et listées d'abord, avec le nombre de notes validées.
- **Note ratée qui revient** : après un essai avec erreur (case fausse, note perdue ou ratée), la même position est tirée en priorité 3 tirages plus tard (`TIRAGES_AVANT_RETOUR`), si son nom n'est pas parmi les 2 derniers tirés ; sinon au tirage suivant. Le journal la marque `revient`.

**Départ, fin, records et journal**
- Départ : « Commencer aux cordes à vide », ou « Reprendre au niveau N » (mêmes notes, réussites remises à zéro) et « Recommencer aux cordes à vide » (avec confirmation), dans la difficulté choisie ; les autres difficultés gardent leur niveau. Le niveau et les notes de la difficulté jouée sont enregistrés à chaque passage et à la fin.
- Fin (stop ■ de la pause ou du bilan d'un niveau) : score, niveaux, notes jouées, justes, cases fausses, perdues, ratées, meilleure série, vitesse la plus haute, temps de réponse médian, et les notes du niveau de la moins réussie à la mieux réussie ; « Continuer au niveau N », « Accueil », « Exporter le journal ».
- **Records** (choix du 31/10/2026) : meilleur score et plus haut niveau **par difficulté** (version 3.1), ceux de la difficulté choisie affichés au départ ; « Nouveau record ! » en fin de partie quand la partie bat le record de sa difficulté. La fin de partie donne la difficulté ; les statistiques, les records de chaque difficulté jouée.
- **Journal** (choix du 31/10/2026) : chaque partie, avec chaque essai (temps, résultat, case touchée, cases fausses, réussites de toutes les méthodes), comme le journal progressif du POC (§16.6) sans les données du micro. Gardé à part de la progression (clé `fretmap.journal-mode1.v1`, 20 dernières parties), exporté en `journal-mode1-AAAAMMJJ-HHMM.json` (format `fretmap-mode1-journal`, version 1), pour régler le jeu.

**Statistiques par note**
- Pour chaque mode et chaque couple (corde, case) : nombre de tentatives, nombre de réussites, temps de réponse moyen.
- Mode 1 : une case juste est comptée sur la position touchée (seule connue : corde 1 pour Mi à vide, ou case 12) ; une case fausse, une note perdue ou ratée, sur la position tirée. Temps : depuis que la note est attendue, ou depuis la dernière case fausse. Le jeu ne lit pas ces statistiques : il a sa propre réussite par note, sur la partie.
- Mode 2 : les notes les moins maîtrisées reviennent plus souvent (tirage pondéré, statistiques du mode 2) : poids d'une position = 1 + 3 × (erreurs + 1) / (tentatives + 2).

### 5.2 Mode 2 : jouer la note

**Ce que le micro peut vérifier** : la hauteur jouée, donc le nom de la note, et l'octave si l'option « octave stricte » est active. Il ne peut pas vérifier la corde : une même note se joue à plusieurs endroits (B4 = corde 2 case 12 = corde 1 case 7). La corde affichée est une consigne ; les statistiques sont attribuées à la position demandée.

**Déroulement**
1. Affichage de la question : la note et la corde ; l'utilisateur cherche la case. L'option « afficher la case » (aide) montre la position complète. Comme en mode 1, le niveau et cette option se choisissent au-dessus de la question ; l'option est aussi dans l'écran Réglages.
2. Calibrage au démarrage du micro : 2 s de mesure du bruit ambiant, avec la consigne « ne jouez pas ».
3. L'utilisateur joue la note. Consigne affichée : étouffer la corde précédente avant de jouer.
4. Seule compte la **première note stable après une attaque** (stable 100 ms sur le même demi-ton). Les changements de note pendant la résonance, sans nouvelle attaque, sont ignorés.
5. Si cette première note est celle de la question précédente (corde précédente qui sonne encore), elle est ignorée une fois ; ensuite, elle compte comme une erreur.
6. Validation : écran vert avec la note détectée et l'écart en cents. Passage à la note suivante après 1 seconde.
7. Si la note est fausse : affichage de la note jouée. Elle compte comme une réponse fausse (score, série, statistiques de la position demandée) et la question reste posée jusqu'à la bonne note, qui compte comme une réponse juste. Trois erreurs consécutives sur la même question déclenchent un rappel de la position sur le manche.
8. Une attaque sans note stable au bout de 1,5 s affiche « Note non reconnue, rejouez » et ne compte pas comme une erreur.

**Tolérance**
- Par défaut : la note est juste si elle tombe sur le bon demi-ton (±50 cents), comme dans le POC. Le POC a mesuré des notes justes jouées jusqu'à +30 cents près du sillet.
- Options « justesse » : ±30 ou ±20 cents, pour les niveaux avancés.
- Octave : par défaut, le nom de la note suffit (E2 et E3 sont équivalents). Option « octave stricte ».

**Plage de notes**
- Cases 0 à 12, soit E2 à E5.
- Plage validée par le scénario 6 du POC (27/10/2026) : 42 notes sur 42 de F4 à E5 (cases 6 à 12 des cordes 2 et 1), H2 à 96,9 % de E2 à E5. Une constante unique fixe cette limite.
- Dans les aigus, les notes jouées sortent jusqu'à +18 cents (corde 2, cases 9 à 11) : elles restent dans toutes les tolérances proposées, ±20 comprise.

**Indicateur en direct**
- Note détectée, fréquence, écart en cents, barre de niveau sonore.
- Message « Jouez la note… » quand le silence est détecté pendant plus de 3 secondes.

### 5.3 Accordeur

Repris du POC, avec les mêmes fonctions :
- Accordages : standard (E A D G B E), demi-ton plus bas, drop D, DADGAD.
- Mode cordes (sélection automatique ou manuelle) et mode chromatique.
- Aiguille de −50 à +50 cents, zone verte à ±5 cents, orange à ±15. Au-delà de ±50 cents, le repère reste au bord et le texte indique « beaucoup trop bas / trop haut ».
- Référence A4 réglable de 430 à 450 Hz.
- Retour visuel quand la corde est juste pendant 300 ms, bip optionnel (réglage « retour sonore », aussi sur l'écran de l'accordeur).
- La hauteur est suivie en continu pendant que l'on tourne la mécanique, sans attendre de nouvelle attaque, avec la tolérance d'octave.

Accessible depuis la page d'accueil, pas seulement depuis un mode.

### 5.4 Niveaux et réglages

**Niveaux du mode 2** (progression linéaire, déverrouillage automatique ; depuis la version 3.0, le mode 1 a les niveaux de son jeu, §5.1)

| Niveau | Contenu | Condition de passage |
|---|---|---|
| 1 | Cordes à vide (E, A, D, G, B, E) ; la question ne donne pas la corde | 80 % de réussite sur les 20 dernières réponses |
| 2 | Cases 0 à 5, notes naturelles | 80 % sur les 20 dernières réponses |
| 3 | Cases 0 à 5, toutes les notes | 80 % sur les 30 dernières réponses |
| 4 | Cases 0 à 7, notes naturelles | 80 % sur les 30 dernières réponses |
| 5 | Cases 0 à 7, toutes les notes | 80 % sur les 30 dernières réponses |
| 6 | Cases 0 à 12, notes naturelles | 80 % sur les 30 dernières réponses |
| 7 | Cases 0 à 12, toutes les notes (manche complet) | Pas de passage, mode libre |

- Les deux modes sont indépendants : chacun a son niveau atteint et ses dernières réponses.
- Seules comptent les réponses données au niveau atteint du mode. Dès que les 20 (ou 30) dernières atteignent 80 % de réussite, le niveau suivant est débloqué, annoncé, et commence à la question suivante ; le décompte repart de zéro.
- Le menu « Niveau » propose les niveaux débloqués ; les suivants sont visibles mais verrouillés. Un niveau inférieur sert d'entraînement : ses réponses ne font pas progresser.

En mode 2, un niveau dont les positions dépassent la plage validée (5.2) est limité à cette plage.

Les notes sont affichées en dièses (A#, convention du POC), dans la notation choisie dans les réglages.

**Notation des notes**
- Anglo-saxonne : C, C#, D, D#, E, F, F#, G, G#, A, A#, B.
- Française : Do, Do#, Ré, Ré#, Mi, Fa, Fa#, Sol, Sol#, La, La#, Si.
- Les deux (défaut) : la notation française d'abord, l'anglo-saxonne entre parenthèses : « Mi (E) », « Do# (C#) ».
- L'octave garde le même numéro dans les deux notations (Mi2 = E2, La4 = A4 : numérotation scientifique).
- Places étroites (bulles des cases du manche) : avec « les deux », la note française au-dessus et l'anglo-saxonne en dessous, en plus petit.
- Toutes les notes affichées suivent ce réglage : questions et retours des modes 1 et 2, notes du manche, indicateur en direct, accordeur, libellés pour lecteurs d'écran. Le stockage, les statistiques, l'export JSON et les comparaisons restent en notation anglo-saxonne (C#4) : seul l'affichage change.

**Réglages** (accessibles en permanence)
- Tolérance du mode 2 : demi-ton (défaut) / ±30 / ±20 cents
- Octave stricte (oui / non)
- Notation des notes : anglo-saxonne / française / les deux (défaut)
- Afficher la case en mode 2 (oui / non)
- Référence A4 (430 à 450 Hz)
- Seuil de silence : « Mesurer le bruit ambiant » (2 s, sans jouer), fait aussi au démarrage du micro
- Retour sonore (oui / non) : bip court (1760 Hz, hors de la plage détectée) quand la note du mode 2 ou la corde de l'accordeur est juste ; désactivé par défaut
- Exporter / importer la progression (JSON) ; l'import remplace la progression après confirmation
- Réinitialiser la progression (avec confirmation) : niveau, scores et statistiques ; les réglages sont gardés

---

## 6. Modèle de données

Stockage en `localStorage`, clé `fretmap.v1`. Version du schéma dans l'objet pour permettre les migrations.

```ts
type Corde = 1 | 2 | 3 | 4 | 5 | 6;            // 1 = la plus aiguë (E4), 6 = la plus grave (E2)
type Case = number;                             // 0 à 12
type Mode = 1 | 2;

interface Statistique {
  mode: Mode;
  corde: Corde;                                 // en mode 2 : corde demandée
  case: Case;                                   // en mode 2 : case de la position demandée
  tentatives: number;
  reussites: number;
  tempsMoyenMs: number;                         // en mode 2, inclut la latence de détection (environ 200 ms)
  derniereDate: string;                         // ISO 8601
}

interface Reglages {
  tolerance: 50 | 30 | 20;                      // 50 = demi-ton (défaut)
  octaveStricte: boolean;
  afficherCaseMode2: boolean;
  a4: number;                                   // 430 à 450
  seuilSilenceDb: number;                       // mesuré ; −45 par défaut
  retourSonore: boolean;
  notation: 'anglo-saxonne' | 'francaise' | 'les-deux';  // affichage seulement ; 'les-deux' par défaut
}

interface AvancementMode {
  niveauAtteint: 1 | 2 | 3 | 4 | 5 | 6 | 7;  // plus haut niveau débloqué
  dernieresReponses: boolean[];               // au niveau atteint, 20 ou 30 au plus (5.4)
}

type Difficulte = 'facile' | 'normal' | 'difficile' | 'hardcore';

interface ProgressionJeu {                    // jeu du mode 1 (§5.1)
  difficulte: Difficulte;                     // 'normal' par défaut
  niveaux: Record<Difficulte, {               // un niveau par difficulté (version 4)
    niveau: number;                           // niveau atteint
    positions: { corde: Corde; case: Case }[];  // notes du niveau (cordes à vide au départ ; naturelles en facile)
  }>;
  records: Record<Difficulte, { score: number; niveau: number }>;
}

interface ProgressionJeux {                   // trois jeux du mode 1 (§5.1), version 5
  maitrise: Record<string, { boite: number; aRevoirMs: number; essais: number; justes: number }>;  // « placer:6-3 »
  duel: Record<string, number>;               // étoiles par combat (« 1-1 », « 1-1# » avec les dièses)
  route: { record: number; secteur: number };
  ciel: Partial<Record<NomNote, { etoiles: number; aRevoirMs: number }>>;
  serie: { jours: number; dernier: string };
  defi: { jour: string; faits: ('duel' | 'route' | 'ciel')[] };
  points: number;
  son: boolean;
}

interface Progression {
  version: 5;
  avancement: { 2: AvancementMode };          // niveaux du mode 2
  jeu: ProgressionJeu;                        // « Notes qui tombent »
  jeux: ProgressionJeux;
  statistiques: Statistique[];
  reglages: Reglages;
}
```

Règles :
- Les statistiques sont mises à jour à chaque réponse, dans le mode concerné. Une attaque « non reconnue » (5.2) n'est pas une réponse.
- Une migration est prévue dès la v1 (fonction `migrer(progression)`). Version 2 : la version 1 (`niveauActuel` commun aux deux modes, `scoreParNiveau` jamais rempli) est convertie ; son niveau devient le niveau atteint des deux modes. Version 3 : l'avancement du mode 1 et le réglage `afficherNotes` sont abandonnés, le jeu du mode 1 commence aux cordes à vide, les statistiques et les autres réglages sont gardés. Version 3.1 de la spec, sans changer de schéma : `difficulte` et `records` s'ajoutent au jeu ; un `record` unique devient celui du mode normal, une difficulté absente ou inconnue devient normal. Version 4 (spec 3.5) : le niveau et les notes du jeu, communs aux difficultés en version 3, deviennent ceux de chaque difficulté ; le facile repart aux cordes à vide s'ils ont des notes altérées (comme un niveau invalide, ou un niveau du facile avec des notes altérées dans un fichier importé). Version 5 (spec 4.0) : les trois jeux s'ajoutent et commencent à zéro ; tout le reste est gardé. Un champ absent ou invalide des jeux reprend sa valeur neuve sans perdre les autres.
- Le journal des parties du mode 1 est à part (§5.1), hors de l'export de la progression.
- Un export JSON et un import JSON permettent de sauvegarder la progression manuellement.
- Un réglage ajouté sans changer le sens des autres ne change pas la version du schéma : `migrer` complète les réglages absents avec leur valeur par défaut (cas de `notation`).

---

## 7. Interface et parcours

**Écrans**
1. **Accueil** : les trois jeux du mode 1 et l'accès aux autres écrans (§5.1). L'ancien accueil (boutons Mode 1, Mode 2, Accordeur, Statistiques, Réglages) est sur une page à part.
2. **Mode 1** : écrans de chaque jeu. « Notes qui tombent » (ancienne page) : départ (reprise, records, journal), partie (manche et notes qui tombent, score, niveau, réussite, vitesse, bouton pause ; écran de pause avec lecture ▶ et stop ■), fin de partie.
3. **Mode 2** : question, indicateur en direct, historique des dernières réponses, bouton « Arrêter ».
4. **Accordeur** : aiguille, sélection de corde, accordage, A4.
5. **Statistiques** : tableau des positions (grille 6 × 13, par mode) colorées selon le taux de réussite, niveau atteint, séries.
6. **Réglages** : liste des options de 5.4, installation.

**Parcours minimal**
- Au premier lancement : page d'accueil avec les trois jeux, premier combat du duel ouvert. Aucune inscription, aucun formulaire.
- Mode 2 et accordeur demandent le micro au premier usage, avec un texte explicatif avant la demande de permission, puis la consigne de calibrage (« ne jouez pas pendant 2 s »).

**Mobile**
- Interface pensée pour Android en portrait. Cibles tactiles d'au moins 44 px.
- Pas de survol (hover) nécessaire pour une action.
- Le bouton « Démarrer » du micro est toujours visible en mode 2.
- Tant que le micro écoute (mode 2, accordeur), l'écran ne se met pas en veille (Screen Wake Lock) : on joue les mains sur la guitare. Sans effet si le navigateur ne le permet pas ou le refuse (économie d'énergie).

**Installation** (version 4.1)
- Le site s'installe depuis le navigateur comme une application : icône sur l'écran d'accueil, ouverture sans barre d'adresse (`public/manifest.webmanifest`).
- Bouton « Installer sur l'écran d'accueil » sur l'accueil et dans les réglages, seulement quand le navigateur permet l'installation (événement `beforeinstallprompt`, Chrome). Sinon, les réglages disent comment faire depuis le menu du navigateur, ou que l'application est installée.
- Après une première visite, l'application s'ouvre sans réseau (service worker, `hors-ligne/sw.js`). Avec du réseau, la page vient toujours du site : une nouvelle version s'affiche à l'ouverture suivante. Les POC publiés sous le site ne sont pas gardés hors ligne.

**Langue** (version 4.4, `src/langue.ts`)
- Français ou anglais, bouton FR / EN sur l'accueil. Le choix est gardé sur l'appareil, hors de l'export de la progression.
- Tant que rien n'a été choisi : la première langue du navigateur parmi les deux, l'anglais s'il n'en a aucune des deux.

**Compteur de visites** (`src/visites.ts`)
- GoatCounter, sans cookie : pages vues, provenance, pays, navigateur, taille d'écran. Rien sur les parties ni la progression. Seule l'application est comptée, pas les POC, et seulement sur le site public.
- Langue de l'interface à l'ouverture : événements `interface-fr` et `interface-en`. Une langue changée ensuite n'est comptée qu'à l'ouverture suivante.
- Inactif tant que `CODE_GOATCOUNTER` est vide. Le script est une version figée, contrôlée par son empreinte.
- Une visite sans réseau n'est pas comptée. Ouvrir le site avec `#toggle-goatcounter` exclut le navigateur utilisé, ou le compte de nouveau.

**Accessibilité**
- Contrastes WCAG AA au minimum.
- Couleur jamais seule : une bonne réponse est aussi signalée par une icône et un texte.
- Mode 1 utilisable au clavier (flèches pour la sélection, Entrée pour valider, P pour la pause) sur ordinateur.

---

## 8. Architecture des fichiers

L'application est dans `app/`, à côté du POC qui reste la référence de mesure. GitHub Pages publie l'application à la racine du site et le POC sous `/poc/` : le workflow `.github/workflows/pages.yml` existant est adapté, `ci.yml` lance les tests des deux projets.

```
fretmap/
├── .github/workflows/
│   ├── ci.yml                       # Existant : tests et build (POC et application)
│   └── pages.yml                    # Existant : déploiement, à adapter (application + POC sous /poc/)
├── docs/                            # Spécifications et revues
├── poc-guitare/                     # POC, inchangé (campagne de mesure, scénario 6)
└── app/
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── hors-ligne/                  # Service worker et plugin Vite qui y inscrit les fichiers du build
    ├── src/
    │   ├── main.ts                  # Point d'entrée : monte App.svelte
    │   ├── App.svelte               # Routage simple entre écrans
    │   ├── visites.ts               # Compteur de visites (GoatCounter)
    │   ├── etat.svelte.ts           # État de l'application : progression chargée, réponses et réglages enregistrés
    │   ├── audio/                   # Copié du POC sans modification
    │   │   ├── micro.ts
    │   │   ├── pitch.ts             # ChaineDetection : attaque, lissage, stabilité, tolérance d'octave
    │   │   └── niveau.ts
    │   ├── music/                   # Fonctions pures, testées
    │   │   ├── notes.ts             # Copié du POC : fréquence ↔ MIDI ↔ nom
    │   │   ├── accordages.ts        # Copié du POC
    │   │   ├── notation.ts          # Nom affiché d'une note : anglo-saxon, français ou les deux
    │   │   └── manche.ts            # Note d'une position (corde + case), positions d'une note
    │   ├── progression/
    │   │   ├── modele.ts            # Types du §6 et valeurs par défaut des réglages
    │   │   ├── stockage.ts          # Lecture et écriture localStorage, migration
    │   │   ├── statistiques.ts      # Mise à jour et pondération des tirages
    │   │   └── niveaux.ts           # Règles de passage de niveau
    │   ├── jeu/                     # Jeu du mode 1, repris de poc-chute/src/jeu/ : chute, partie, réussite, journal
    │   ├── quiz/
    │   │   ├── score.ts             # Score de session : bonnes réponses, séries
    │   │   ├── tirage.ts            # Choix de la question selon le niveau
    │   │   └── validation.ts        # Réponse du mode 1 ; mode 2 : règles de Campagne.traiterNote du POC
    │   ├── ui/
    │   │   ├── textes.ts            # Tous les textes de l'interface
    │   │   ├── ecrans/
    │   │   │   ├── Jeux.svelte          # Page d'accueil et trois jeux
    │   │   │   ├── AncienAccueil.svelte # Ancienne page d'accueil
    │   │   │   ├── Mode1.svelte
    │   │   │   ├── Mode2.svelte
    │   │   │   ├── Accordeur.svelte
    │   │   │   ├── Statistiques.svelte
    │   │   │   └── Reglages.svelte
    │   │   └── composants/
    │   │       ├── Manche.svelte    # Manche : grille de boutons (clavier, lecteurs d'écran), pas un SVG
    │   │       ├── Aiguille.svelte
    │   │       ├── BarreNiveau.svelte
    │   │       └── …                # Boutons et autres éléments communs
    │   └── styles.css
    ├── tests/
    │   ├── unit/                    # Vitest
    │   └── e2e/                     # Playwright
    └── public/
        ├── icone.svg                # Et les icônes PNG qui en sont tirées
        └── manifest.webmanifest     # Installation sur le téléphone
```

Les modules `music/`, `progression/`, `quiz/` et `audio/` sont en TypeScript pur, sans Svelte, et `music/`, `progression/` et `quiz/` ne dépendent pas du DOM : ils doivent être testables sans navigateur. Les composants Svelte affichent l'état et transmettent les actions ; ils ne contiennent pas de logique métier.

Les règles de validation du mode 2 (première note stable après une attaque, note précédente ignorée une fois, non-détection au bout de 1,5 s) sont dans `poc-guitare/src/journal/campagne.ts` (`Campagne.traiterNote`) : les reprendre dans `quiz/validation.ts` avec leurs tests (`poc-guitare/tests/campagne.test.ts`).

---

## 9. Points de vigilance

- **Octave erronée** : dans le POC, les sauts d'octave venaient des cordes graves pendant la résonance (E2 → E3) et de l'harmonique 4 (B3 → B5), pas de l'attaque. La tolérance d'octave les supprime : aucune erreur d'octave à l'attaque sur 272 notes. Elle doit rester activée ; l'option « octave stricte » est donc possible.
- **Tolérance réelle** : le POC validait sur le demi-ton. Les notes justes jouées près du sillet ont atteint +30 cents (pression du doigt, justesse de la guitare). Ne pas resserrer la tolérance par défaut sans nouvelle mesure.
- **Corde précédente** : au changement de corde, la corde précédente qui sonne encore a causé 4 des 7 erreurs d'une session du POC. Consigne d'étouffer, et note précédente ignorée une fois (5.2).
- **Résonance de caisse** : vers 95 à 110 Hz sur une guitare acoustique, elle domine quand la corde s'éteint. D'où la règle « première note après l'attaque ».
- **Latence** : mesurée dans le POC sur Android : médiane de 183 à 200 ms, 269 notes sur 271 sous 300 ms, maximum 333 ms (aigus de la corde 2), sans la latence d'entrée du matériel. Si elle dépasse 300 ms sur un appareil, réduire la fenêtre d'analyse à 2048 et le signaler dans la documentation.
- **Calibrage** : un seuil de silence mesuré pendant que l'on joue est trop haut et bloque toute détection. La consigne « ne jouez pas » est obligatoire.
- **Permissions micro** : messages d'erreur clairs pour refus, absence de micro, et micro occupé par une autre application (repris de `ErreurMicro` du POC).
- **Mise en veille** : quand l'onglet passe en arrière-plan, arrêter le micro et le quiz, puis proposer de reprendre.
- **Perte de progression** : `localStorage` peut être vidé par le navigateur. L'export JSON est donc une fonction visible dans les réglages.
- **Guitare désaccordée** : afficher un rappel vers l'accordeur si le mode 2 échoue plusieurs fois de suite sur la même corde, ou si l'écart moyen des notes justes d'une corde dépasse 20 cents.

---

## 10. Tests

**Unitaires (Vitest)**
- `notes.ts` : conversions fréquence ↔ MIDI ↔ nom, cas limites (A4 à 432 Hz, fréquences hors plage). Les tests du POC sont repris.
- `manche.ts` : pour chaque corde et chaque case, la note calculée est correcte (couvrir les 6 × 13 positions).
- `accordages.ts` : chaque accordage renvoie six notes et les fréquences attendues.
- `notation.ts` : les 12 noms dans les trois notations, avec et sans octave, format « les deux ».
- `validation.ts` : mode 1 (juste, fausse, case équivalente sur la même corde) ; mode 2 (dans la tolérance, hors tolérance, octave stricte et non stricte, première note après l'attaque, changement sans attaque ignoré, note précédente ignorée une fois, non-détection).
- `niveaux.ts` : passage de niveau au seuil, pas de passage en dessous, niveau 7 sans fin, limite de plage du mode 2.
- `stockage.ts` : sauvegarde, lecture, migration (versions 1 et 2, dont l'export de l'utilisateur du 31/10/2026, et un réglage `notation` absent qui devient `les-deux`), comportement si `localStorage` est vide ou corrompu.
- `jeu/` : tests du POC repris (chute, enchaînement, horloge, difficulté, réussite) ; `partie.test.ts` (note immobile, case juste et fausse, note perdue et ratée, cordes à vide au nom seul, passage de niveau, reprise, tirage des nouvelles notes, journal) ; `journal.test.ts` (export, 20 parties gardées, stockage plein).
- `jeux-*.test.ts` : règles des trois jeux, mémoire, progression (lecture tolérante), journal, sons.
- `mode1.test.ts` (composant, « Notes qui tombent ») : compte à rebours, case juste et fausse, pause, passage de niveau, fin, records, reprise.

**End-to-end (Playwright)**
- Trois jeux : premier combat gagné, enregistré, exporté dans le journal et compté dans les statistiques ; erreur et pause ; course ; constellation ; rien ne déborde à 360 px.
- « Notes qui tombent » : case juste, case fausse, fin, record, journal exporté, statistiques ; passage au niveau 2 sans débordement à 360 px, puis reprise au niveau 2.
- Réglages : modification et persistance après rechargement.
- Export et import JSON.
- Mode 2 : Chromium avec un micro simulé par un fichier WAV (`--use-fake-device-for-media-stream`, `--use-file-for-fake-audio-capture`). Le fichier commence par au moins 2 s de silence (calibrage), puis contient une note juste et une note fausse. Méthode utilisée pendant le POC.

**Checklist manuelle (mode 2, à chaque version)**
- [ ] Guitare acoustique, Android, Chrome : campagne guidée du POC (scénarios 1, 3 et 6), au moins 90 % de bonnes notes ; journal analysé avec le skill `analyser-journal`
- [ ] Silence de 30 s (scénario 4) : aucune fausse note affichée
- [ ] Mode 2 de l'application : une série complète au niveau 3
- [ ] Refus du micro : message explicite, pas de blocage
- [ ] Passage en arrière-plan puis retour : micro arrêté, reprise possible

---

## 11. Critères d'acceptation

La version 1 est terminée quand :

- [ ] `npm run dev`, `npm run build` et `npm test` passent sans erreur dans `app/`
- [ ] Le déploiement GitHub Pages se fait automatiquement depuis `main`, application à la racine du site et POC sous `/poc/`
- [ ] La page d'accueil propose les trois jeux (§5.1), avec niveaux, points, records, journal et statistiques
- [ ] Le mode 2 valide les notes des cases 0 à 12 sur Android avec guitare acoustique
- [ ] L'accordeur couvre les quatre accordages et la référence A4 réglable
- [ ] La progression survit à un rechargement, et l'export et l'import JSON fonctionnent
- [ ] Les réglages sont persistants et modifient le comportement immédiatement
- [ ] Toute l'interface est en français
- [ ] La notation des notes choisie (anglo-saxonne, française ou les deux) s'applique à tous les écrans
- [ ] Les tests unitaires couvrent les modules `music/`, `progression/` et `quiz/`
- [ ] La checklist manuelle du mode 2 est cochée pour la version livrée

---

## 12. Phases de développement

| Phase | Contenu | Livrable |
|---|---|---|
| 0 | Points à confirmer tranchés (fait le 26/10/2026) ; scénario 6 du POC joué le 27/10/2026 | Spécification figée |
| 1 | Mise en place dans `app/` : Vite, Svelte, TypeScript, lint, adaptation de `ci.yml` et `pages.yml`, copie des modules `audio/` et `music/` du POC avec leurs tests | Page d'accueil déployée, POC toujours en ligne sous `/poc/` |
| 2 | Modèle de données, stockage, `music/manche.ts` testé | Tests unitaires verts |
| 3 | Mode 1 : manche, quiz, score, statistiques ; niveau au choix jusqu'à la phase 6 | Mode 1 jouable |
| 4 | Mode 2 : détection, validation, indicateur en direct, test end-to-end avec micro simulé | Mode 2 jouable sur Android |
| 5 | Accordeur complet, réglages (dont la notation des notes, déjà affichée et réglable dans le mode 1), export et import | Accordeur et réglages |
| 6 | Niveaux, pondération des tirages, finitions visuelles, accessibilité | Version 1 candidate |
| 6 bis | Mode 1 : jeu « Notes qui tombent » au toucher, repris du mode progressif du POC (§5.1), records, journal ; schéma version 3 (31/10/2026) ; puis choix de la difficulté et records par difficulté (version 3.1) ; hardcore en note acquise, facile plus facile, notes validées visibles, note ratée qui revient (version 3.2) ; passage de niveau avec un bouton (version 3.3) ; rapidité depuis la demande (version 3.4) ; facile en notes naturelles, un niveau par difficulté, schéma version 4 (version 3.5) ; difficultés distinguées par la vitesse, les essais et la rapidité, hardcore en « 4 sur 5 » (version 3.6) ; bilan du passage posé sur le manche (version 3.7), sans la liste des nouvelles notes (version 3.8) ; écran de pause plein écran, pictos lecture et stop, plus de bouton « Arrêter » pendant le jeu (version 3.9) ; réussites remises à zéro à chaque niveau (version 3.10) | Mode 1 jouable |
| 6 ter | Mode 1 : duel, course et constellations repris de `poc-jeux/`, « Notes qui tombent » gardé, journal des jeux, schéma version 5 (version 4.0, 30/12/2026) | Mode 1 en trois jeux |
| 6 quater | Les trois jeux en page d'accueil, ancien accueil et « Notes qui tombent » sur une page à part (version 4.2, 30/12/2026) | Nouvelle page d'accueil |
| 6 quinquies | Boss du duel en mélodies, « couplet et refrain » (version 4.3, 01/01/2027) | Boss jouables |
| 7 | Tests terrain sur Android avec guitare (checklist), corrections | Version 1 publiée |

---

## 13. Consignes pour Claude Code

- Le mode 2 (phase 4) couvre les cases 0 à 12 : le scénario 6 du POC a validé la plage jusqu'à E5.
- Commencer par la phase 1 et la phase 2. Ne pas construire l'interface avant que les modules `music/` et `progression/` soient testés.
- Reprendre le code audio du POC sans le modifier, sauf si une constante doit changer. Toute modification est notée dans le commit et justifiée par une mesure.
- Ne pas modifier `poc-guitare/` : il reste l'outil de mesure (campagne guidée).
- Garder les textes de l'interface dans un fichier dédié (`src/ui/textes.ts`), pour faciliter une future traduction.
- Ne pas ajouter de fonctionnalité hors périmètre, en particulier comptes, backend et accords.
- Chaque phase se termine par un commit propre et une mise à jour du `README.md`.
- En cas de doute sur une valeur (tolérance, seuil, clarté), la signaler dans la réponse plutôt que de la deviner.
