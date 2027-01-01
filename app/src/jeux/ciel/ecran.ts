// Écrans des constellations : album des 12 notes, puis le ciel où l'on allume chaque position de la note.
import { apprendre } from '../commun/maitrise';
import { Carnet } from '../commun/journal';
import { finirPartie } from '../commun/progression';
import { animer, creerGrille } from '../commun/grille';
import {
  boutonIcone,
  boutonSon,
  h,
  icone,
  lancerBoucle,
  nomDouble,
  ouvrirPause,
  rangeeEtoiles,
  type App,
  type Ecran,
  nomCourt,
  remonter,
} from '../commun/ui';
import { NUMEROS_CORDES, noteDePosition, type Position } from '../../music/manche';
import type { NomNote } from '../../music/notes';
import {
  ALTEREES,
  Constellation,
  NATURELLES,
  PALIT_APRES_MS,
  RAPIDE_MS,
  SOUFFLES,
  duGraveALAigu,
  eclat,
  liens,
  octaveDepuis,
  type EvenementCiel,
} from './regles';
import { t } from '../../langue';
import { SceneCiel, TRACE_MS, teinteDe, vignette } from './scene';

const nomA = (p: Position) => nomCourt(noteDePosition(p).nom);
/** Temps sans réponse avant qu'une étoile scintille, à la première découverte d'une constellation. */
const AIDE_MS = 5000;
/** À la réussite : temps entre deux étoiles qui sonnent, puis avant le bilan. */
const PAS_SON_MS = 420;
const APRES_SON_MS = 800;

export const ecranCiel: Ecran = (racine, app) => {
  let fermer = () => {};
  const album = () => {
    fermer();
    const { ciel } = app.progression;
    const maintenant = Date.now();
    const etoiles = (n: NomNote) => ciel[n]?.etoiles ?? 0;
    const naturellesFaites = NATURELLES.every((n) => etoiles(n) > 0);
    const palies = Object.values(ciel).filter((c) => c && maintenant >= c.aRevoirMs).length;
    const canvas = h('canvas', { class: 'scene', 'aria-hidden': 'true' });
    const scene = new SceneCiel(canvas);
    const boucle = lancerBoucle((t, dt) => scene.dessiner(t, dt));
    fermer = () => boucle.arreter();
    const carte = (n: NomNote) => {
      const c = ciel[n];
      const ouverte = !n.includes('#') || naturellesFaites;
      const palie = c !== undefined && maintenant >= c.aRevoirMs;
      const b = h(
        'button',
        {
          type: 'button',
          class: `constellation${palie ? ' palie' : ''}${c ? '' : ' neuve'}`,
          disabled: !ouverte,
          'aria-label': t(
            `Constellation de ${nomCourt(n)}${ouverte ? '' : ', verrouillée'}${palie ? ', à rallumer' : ''}`,
            `${nomCourt(n)} constellation${ouverte ? '' : ', locked'}${palie ? ', to relight' : ''}`,
          ),
          onclick: () => jouer(n),
        },
        vignette(n, c ? eclat(c, maintenant) : 0),
        nomDouble(n),
        ouverte ? rangeeEtoiles(etoiles(n)) : icone('cadenas'),
      );
      b.style.setProperty('--teinte', teinteDe(n));
      return b;
    };
    racine.className = 'ecran ciel album';
    racine.replaceChildren(
      canvas,
      h(
        'header',
        { class: 'barre' },
        boutonIcone('retour', t('Accueil', 'Home'), app.accueil),
        h('h1', {}, t('Ciel de cordes', 'Sky of Strings')),
        boutonSon(app),
      ),
      h(
        'p',
        { class: 'intro' },
        palies > 0
          ? t(
              `${palies} constellation${palies > 1 ? 's pâlissent' : ' pâlit'} : rallume-${palies > 1 ? 'les' : 'la'}.`,
              palies > 1
                ? `${palies} constellations are fading: relight them.`
                : '1 constellation is fading: relight it.',
            )
          : t(
              'Chaque note dessine une constellation sur le manche. Trouve toutes ses étoiles.',
              'Each note draws a constellation on the fretboard. Find all its stars.',
            ),
      ),
      h('div', { class: 'grille-album' }, ...NATURELLES.map(carte), ...ALTEREES.map(carte)),
      ...(naturellesFaites
        ? []
        : [
            h(
              'p',
              { class: 'note-bas' },
              t(
                'Les dièses s’ouvrent quand les sept notes naturelles brillent.',
                'Sharps unlock once all seven natural notes shine.',
              ),
            ),
          ]),
    );
    remonter(racine);
  };
  const jouer = (n: NomNote) => {
    fermer();
    app.sons.reveiller();
    fermer = allumer(racine, app, n, album, jouer);
  };
  album();
  return () => fermer();
};

function allumer(racine: HTMLElement, app: App, nom: NomNote, album: () => void, jouer: (n: NomNote) => void) {
  const { sons, progression } = app;
  const decouverte = !progression.ciel[nom];
  const canvas = h('canvas', { class: 'scene', 'aria-hidden': 'true' });
  const jeu = new Constellation(nom, 0);
  const grille = creerGrille(0, 12, (p) => {
    if (!boucle.pause) traiter(jeu.toucher(p, boucle.t));
  });
  const ordre = duGraveALAigu(nom);
  const scene = new SceneCiel(canvas, { nom, centre: (p) => centreDe(p) });
  const reste = h('p', { class: 'reste', 'aria-live': 'polite' });
  const conseil = h('p', { class: 'conseil', 'aria-live': 'polite' });
  const souffles = h('span', { class: 'souffles', role: 'img' });
  const carnet = new Carnet('ciel', { nom, decouverte }, app.ranger);
  let reponseMs = 0;
  let derniereMs = 0;
  let finMs = Infinity;
  let sonMs = Infinity;
  let sonnees = 0;
  let bilan: Extract<EvenementCiel, { type: 'fin' }> | null = null;

  const centreDe = (p: Position) => {
    const a = grille.case(p).getBoundingClientRect();
    const b = canvas.getBoundingClientRect();
    return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
  };

  const boucle = lancerBoucle((t, dt) => {
    scene.dessiner(t, dt);
    if (boucle.pause) return;
    if (decouverte && !jeu.terminee && t - derniereMs > AIDE_MS) {
      derniereMs = t;
      const p = octaveVisee()?.vers ?? jeu.reste[0]!;
      animer(grille.case(p), 'aide', 2600);
    }
    if (sonnees < ordre.length && t >= sonMs) {
      sonMs += PAS_SON_MS;
      sonner(ordre[sonnees++]!);
    }
    if (t >= finMs) {
      finMs = Infinity;
      conclure();
    }
  });
  /** Octave encore éteinte que l'on peut trouver depuis une étoile allumée, la dernière d'abord. */
  const octaveVisee = () => {
    for (const p of [...jeu.allumees].reverse()) {
      const o = octaveDepuis(p);
      if (o && jeu.reste.some((r) => r.corde === o.vers.corde && r.case === o.vers.case)) return { ...o, de: p };
    }
    return null;
  };
  /** Étoile entendue et vue en même temps, pendant le passage du grave à l'aigu. */
  const sonner = (p: Position) => {
    faireSonner(p);
    scene.sonner(p);
    animer(grille.case(p), 'sonne', PAS_SON_MS);
  };
  const faireSonner = (p: Position) => {
    const { midi } = noteDePosition(p);
    sons.note(midi);
    sons.note(midi + 12, 'cloche', 0.35);
  };
  const peindre = () => {
    const n = jeu.reste.length;
    const cordes = NUMEROS_CORDES.filter((c) => jeu.reste.some((p) => p.corde === c));
    reste.textContent =
      n > 0
        ? t(
            `Encore ${n} étoile${n > 1 ? 's' : ''}, corde${cordes.length > 1 ? 's' : ''} ${cordes.join(', ')}`,
            `${n} star${n > 1 ? 's' : ''} left, string${cordes.length > 1 ? 's' : ''} ${cordes.join(', ')}`,
          )
        : '';
    souffles.setAttribute(
      'aria-label',
      t(`${SOUFFLES - jeu.erreurs} erreurs permises`, `Mistakes left: ${SOUFFLES - jeu.erreurs}`),
    );
    souffles.replaceChildren(
      ...Array.from({ length: SOUFFLES }, (_, i) => {
        const e = icone('etoile', true);
        if (i >= SOUFFLES - jeu.erreurs) e.classList.add('perdu');
        return e;
      }),
    );
    for (const b of grille.toutes) delete b.dataset.bonne;
    for (const p of jeu.reste) grille.case(p).dataset.bonne = '';
  };

  const traiter = (evenements: EvenementCiel[]) => {
    for (const e of evenements) {
      if (e.type !== 'fin') {
        carnet.noter(e.position, e.type === 'allumee', boucle.t, boucle.t - reponseMs, e.position);
        reponseMs = boucle.t;
      }
      if (e.type === 'allumee') {
        derniereMs = boucle.t;
        apprendre(
          progression.maitrise,
          'reperer',
          e.position,
          { juste: true, rapide: e.tempsMs <= RAPIDE_MS },
          Date.now(),
        );
        faireSonner(e.position);
        const b = grille.case(e.position);
        b.classList.add('allumee');
        b.replaceChildren(h('span', {}, nomCourt(nom)));
        scene.allumer(e.position);
        const o = decouverte ? octaveVisee() : null;
        scene.octave = o;
        conseil.textContent = o
          ? t(
              `Même note, une octave plus haut : ${o.cordes} cordes à droite, ${o.cases} cases plus bas.`,
              `Same note, one octave higher: ${o.cordes} strings to the right, ${o.cases} frets down.`,
            )
          : '';
      } else if (e.type === 'erreur') {
        sons.erreur();
        const b = grille.case(e.position);
        b.replaceChildren(h('span', {}, nomA(e.position)));
        animer(b, 'faux', 1100);
        setTimeout(() => b.replaceChildren(), 1120);
      } else {
        bilan = e;
        scene.octave = null;
        conseil.textContent = '';
        if (e.reussie) {
          scene.relier(liens(nom));
          conseil.textContent = t(
            'Trait plein : une octave. Pointillé : même hauteur.',
            'Solid line: one octave. Dotted line: same pitch.',
          );
          sonMs = boucle.t + TRACE_MS;
          finMs = sonMs + ordre.length * PAS_SON_MS + APRES_SON_MS;
        } else {
          for (const p of jeu.reste) {
            apprendre(progression.maitrise, 'reperer', p, { juste: false, rapide: false }, Date.now());
            const b = grille.case(p);
            b.classList.add('manquee');
            b.replaceChildren(h('span', {}, nomCourt(nom)));
          }
          finMs = boucle.t + 2600;
        }
      }
    }
    if (evenements.length > 0) peindre();
  };

  const conclure = () => {
    const { reussie, etoiles } = bilan!;
    const points = reussie ? 40 + etoiles * 40 : 10;
    if (reussie) {
      const avant = progression.ciel[nom]?.etoiles ?? 0;
      progression.ciel[nom] = { etoiles: Math.max(avant, etoiles), aRevoirMs: Date.now() + PALIT_APRES_MS[etoiles]! };
    }
    const jour = finirPartie(progression, 'ciel', points, new Date());
    carnet.clore({ reussie, etoiles, erreurs: jeu.erreurs });
    app.sauver();
    const jours = [0, 1, 3, 7][etoiles]!;
    const ouvertes = NATURELLES.every((n) => progression.ciel[n]) ? [...NATURELLES, ...ALTEREES] : NATURELLES;
    const suivante = ouvertes.find((n) => !progression.ciel[n]);
    racine.append(
      h(
        'div',
        { class: 'voile bas', role: 'dialog', 'aria-label': t('Résultat', 'Result') },
        h(
          'h2',
          {},
          reussie
            ? t(`La constellation de ${nomCourt(nom)} brille`, `The ${nomCourt(nom)} constellation shines`)
            : t('Le ciel s’est couvert', 'The sky clouded over'),
        ),
        reussie && rangeeEtoiles(etoiles),
        h(
          'p',
          {},
          reussie
            ? t(
                `+${points} points. Elle pâlira dans ${jours} jour${jours > 1 ? 's' : ''}.${etoiles === 2 ? ' Plus vite pour la 3e étoile.' : etoiles === 1 ? ' Sans erreur, elle brillera plus longtemps.' : ''}`,
                `+${points} points. It will fade in ${jours} day${jours > 1 ? 's' : ''}.${etoiles === 2 ? ' Go faster for the 3rd star.' : etoiles === 1 ? ' With no mistakes, it will shine longer.' : ''}`,
              )
            : t(
                `Il restait ${jeu.reste.length} étoile${jeu.reste.length > 1 ? 's' : ''}, montrées en rouge sur le manche.`,
                `Stars left: ${jeu.reste.length}, shown in red on the fretboard.`,
              ),
        ),
        jour.defiReussi && h('p', { class: 'defi' }, t('Défi du jour réussi !', 'Daily challenge complete!')),
        reussie &&
          suivante &&
          h(
            'button',
            { type: 'button', class: 'action', onclick: () => jouer(suivante) },
            t(`Chercher ${nomCourt(suivante)}`, `Find ${nomCourt(suivante)}`),
          ),
        h(
          'button',
          { type: 'button', class: `action${reussie && suivante ? ' discrete' : ''}`, onclick: () => jouer(nom) },
          reussie ? t('Refaire', 'Play again') : t('Réessayer', 'Try again'),
        ),
        h('button', { type: 'button', class: 'action discrete', onclick: album }, 'Album'),
      ),
    );
    racine.querySelector<HTMLButtonElement>('.voile .action')?.focus();
  };

  racine.className = 'ecran ciel en-jeu';
  racine.style.setProperty('--teinte', teinteDe(nom));
  racine.replaceChildren(
    canvas,
    h(
      'div',
      { class: 'haut' },
      boutonIcone('pause', 'Pause', () => ouvrirPause(racine, boucle, album)),
      h('h1', {}, t('Trouve tous les ', 'Find every '), nomCourt(nom), nomCourt(nom) !== nom && h('small', {}, nom)),
      souffles,
    ),
    reste,
    grille.el,
    conseil,
  );
  peindre();
  return () => {
    boucle.arreter();
    carnet.clore();
    app.sauver();
  };
}
