// Page d'accueil du site, celle des trois jeux : rang, série, défi du jour, affiches et carte de ce que le joueur sait.
import { partSue } from './commun/maitrise';
import { JEUX, jourDe, rangDe, serieEnCours, type Jeu } from './commun/progression';
import { LANGUES, langueCourante, nombre, t, type Langue } from '../langue';
import { boutonIcone, boutonSon, h, icone, type Ecran, nomCourt } from './commun/ui';
import { NUMEROS_CORDES, noteDePosition, positions } from '../music/manche';
import { COMBATS } from './duel/regles';
import { dessinerDecor } from './duel/decor';
import { dessinerHeros, dessinerMonstre } from './duel/sprites';
import { Course } from './route/regles';
import { SceneCourse } from './route/scene';
import { SceneCiel, vignette } from './ciel/scene';

/** Titre et exercice d'un jeu, dans la langue courante. */
const presenter = (jeu: Jeu): { titre: string; exercice: string } =>
  ({
    duel: {
      titre: t('Les Gardiens du manche', 'Guardians of the Fretboard'),
      exercice: t('Trouver la case d’une note', 'Find a note’s fret'),
    },
    route: {
      titre: t('Néon Drive', 'Neon Drive'),
      exercice: t('Nommer la note d’une case', 'Name the note at a fret'),
    },
    ciel: {
      titre: t('Ciel de cordes', 'Sky of Strings'),
      exercice: t('Trouver une note partout', 'Find a note everywhere'),
    },
  })[jeu];

/** Dessine l'affiche d'un jeu avec ses propres graphismes, une seule fois. */
function peindreAffiche(jeu: Jeu, canvas: HTMLCanvasElement): void {
  if (jeu === 'route') {
    const scene = new SceneCourse(canvas);
    scene.vitrine = true;
    scene.dessiner(new Course(1, Infinity), 400, 16);
    return;
  }
  if (jeu === 'ciel') {
    new SceneCiel(canvas).dessiner(300, 16);
    const ctx = canvas.getContext('2d')!;
    const haut = canvas.clientHeight * 0.92;
    const larg = (haut * 176) / 216;
    ['G', 'C', 'A'].forEach((n, i) => {
      const x = canvas.clientWidth * (0.2 + i * 0.3) - larg / 2;
      ctx.drawImage(vignette(n as 'G', 1), x, canvas.clientHeight * 0.01, larg, haut);
    });
    return;
  }
  const l = canvas.clientWidth;
  const haut = canvas.clientHeight;
  canvas.width = Math.ceil(l / 2);
  canvas.height = Math.ceil(haut / 2);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(dessinerDecor(0, canvas.width, canvas.height), 0, 0);
  const sol = Math.round(canvas.height * 0.8) + 7;
  const boss = dessinerMonstre('ampli');
  ctx.drawImage(dessinerHeros(1), Math.round(canvas.width * 0.16), sol - 45);
  ctx.drawImage(boss, Math.round(canvas.width * 0.6), sol - boss.height);
}

/** Ce que la page d'accueil montre autour des jeux : accès aux autres écrans, installation. */
export interface AccueilSite {
  niveauMode2: number;
  ouvrir(ecran: 'mode2' | 'accordeur' | 'statistiques' | 'reglages'): void;
  /** Bouton d'installation, montré ou caché par l'application selon le navigateur. */
  installer: HTMLElement;
  /** Change la langue de l'interface, l'enregistre et redessine la page. */
  changerLangue(langue: Langue): void;
}

/** Choix de la langue : les deux sont visibles, la courante en clair. */
function choixLangue(site: AccueilSite): HTMLElement {
  return h(
    'div',
    { class: 'langues', role: 'group', 'aria-label': t('Langue', 'Language') },
    ...(Object.keys(LANGUES) as Langue[]).map((l) =>
      h(
        'button',
        {
          type: 'button',
          lang: l,
          'aria-label': LANGUES[l],
          'aria-pressed': String(l === langueCourante()),
          onclick: () => l !== langueCourante() && site.changerLangue(l),
        },
        l.toUpperCase(),
      ),
    ),
  );
}

/** Les écrans qui demandent la guitare : mode 2 et accordeur. */
function avecGuitare(site: AccueilSite): HTMLElement {
  const outil = (nom: 'micro' | 'diapason', titre: string, texte: string, ecran: 'mode2' | 'accordeur') =>
    h(
      'button',
      { type: 'button', class: 'outil', onclick: () => site.ouvrir(ecran) },
      icone(nom),
      h('strong', {}, titre),
      h('span', {}, texte),
    );
  return h(
    'section',
    { class: 'guitare' },
    h('h2', {}, t('Avec ta guitare', 'With your guitar')),
    h(
      'div',
      {},
      outil(
        'micro',
        t('Jouer les notes', 'Play the notes'),
        t(
          `Le micro reconnaît la note jouée. Niveau ${site.niveauMode2}`,
          `The mic recognises the note you play. Level ${site.niveauMode2}`,
        ),
        'mode2',
      ),
      outil('diapason', t('Accordeur', 'Tuner'), t('Accorde tes six cordes', 'Tune all six strings'), 'accordeur'),
    ),
  );
}

export const ecranAccueil =
  (aller: (jeu: Jeu) => void, site: AccueilSite): Ecran =>
  (racine, app) => {
    const p = app.progression;
    const maintenant = new Date();
    const serie = serieEnCours(p, maintenant);
    const faits = p.defi.jour === jourDe(maintenant) ? p.defi.faits : [];
    const rang = rangDe(p.points);
    const vaincus = COMBATS.filter((c) => p.duel[c.id]).length;
    const allumees = Object.keys(p.ciel).length;
    const avancees: Record<Jeu, string> = {
      duel: t(
        `Gardiens vaincus : ${vaincus} sur ${COMBATS.length}`,
        `Guardians defeated: ${vaincus} of ${COMBATS.length}`,
      ),
      route:
        p.route.record > 0
          ? t('Record : ', 'Record: ') + nombre(p.route.record)
          : t('Pas encore de record', 'No record yet'),
      ciel: t(`Constellations : ${allumees} sur 12`, `Constellations: ${allumees} of 12`),
    };
    const affiches = JEUX.map((jeu) => {
      const canvas = h('canvas', { 'aria-hidden': 'true' });
      const { titre, exercice } = presenter(jeu);
      const el = h(
        'button',
        { type: 'button', class: `affiche ${jeu}`, onclick: () => aller(jeu) },
        canvas,
        h('span', { class: 'texte' }, h('strong', {}, titre), h('span', {}, exercice), h('small', {}, avancees[jeu])),
        faits.includes(jeu) && h('span', { class: 'fait' }, icone('coche'), t('Fait aujourd’hui', 'Done today')),
      );
      return { jeu, canvas, el };
    });

    const toutes = positions();
    const total = toutes.reduce((s, q) => s + partSue(p.maitrise, q), 0) / toutes.length;
    const carte = h('div', {
      class: 'carte-manche',
      role: 'img',
      'aria-label': t(
        `Manche su à ${Math.round(total * 100)} %`,
        `${Math.round(total * 100)}% of the fretboard learned`,
      ),
    });
    for (let k = 0; k <= 12; k++) {
      carte.append(h('span', { class: 'num' }, String(k)));
      for (const corde of NUMEROS_CORDES) {
        const part = partSue(p.maitrise, { corde, case: k });
        const c = h(
          'i',
          { class: part > 0.3 ? 'su' : '' },
          part > 0 ? nomCourt(noteDePosition({ corde, case: k }).nom) : '',
        );
        c.style.setProperty('--part', String(Math.min(1, part * 1.25)));
        carte.append(c);
      }
    }

    const jauge = h('i');
    jauge.style.transform = `scaleX(${rang.part})`;
    racine.className = 'ecran accueil';
    racine.replaceChildren(
      h(
        'header',
        { class: 'barre' },
        h('h1', {}, 'Fretmap'),
        choixLangue(site),
        boutonSon(app),
        boutonIcone('reglages', t('Réglages', 'Settings'), () => site.ouvrir('reglages')),
      ),
      h('p', { class: 'devise' }, t('Les notes du manche, en jouant', 'Learn the fretboard by playing')),
      h(
        'section',
        { class: 'joueur' },
        h(
          'p',
          {},
          h('strong', {}, rang.nom),
          h(
            'span',
            {},
            rang.suivant
              ? t(`${p.points} sur ${rang.suivant} points`, `${p.points} of ${rang.suivant} points`)
              : `${p.points} points`,
          ),
        ),
        h('div', { class: 'jauge' }, jauge),
        h(
          'p',
          { class: 'defi-jour' },
          h(
            'span',
            {},
            faits.length === 3
              ? t('Défi du jour réussi, à demain !', 'Daily challenge complete, see you tomorrow!')
              : t(
                  `Défi du jour : joue aux trois jeux (${faits.length} sur 3)`,
                  `Daily challenge: play all three games (${faits.length} of 3)`,
                ),
          ),
          h(
            'span',
            {},
            serie > 0
              ? t(`${serie} jour${serie > 1 ? 's' : ''} de suite`, `${serie} day${serie > 1 ? 's' : ''} in a row`)
              : t('Commence ta série', 'Start your streak'),
          ),
        ),
      ),
      h('nav', { 'aria-label': t('Jeux', 'Games') }, ...affiches.map((a) => a.el)),
      avecGuitare(site),
      h(
        'section',
        { class: 'savoir' },
        h('h2', {}, t('Ton manche', 'Your fretboard')),
        h(
          'div',
          {},
          carte,
          h(
            'div',
            { class: 'legende' },
            h('strong', {}, t(`${Math.round(total * 100)} %`, `${Math.round(total * 100)}%`)),
            h(
              'p',
              {},
              t(
                'Une case se colore quand tu sais la trouver, la nommer et la repérer.',
                'A fret lights up once you can find it, name it and spot it.',
              ),
            ),
            h(
              'p',
              {},
              t(
                'Elle ne se remplit pas en un jour : les notes sues reviennent après 12 heures, 3 jours, une semaine, puis 3 semaines.',
                'It doesn’t fill up in a day: notes you know come back after 12 hours, 3 days, a week, then 3 weeks.',
              ),
            ),
          ),
        ),
        h(
          'button',
          { type: 'button', class: 'action', onclick: () => site.ouvrir('statistiques') },
          t('Voir mes statistiques', 'See my statistics'),
        ),
      ),
    );
    racine.append(
      h(
        'section',
        { class: 'aussi' },
        site.installer,
        h(
          'button',
          { type: 'button', class: 'action', disabled: app.nombreParties() === 0, onclick: app.exporterJournal },
          t('Exporter le journal des jeux', 'Export the game log'),
        ),
      ),
    );
    const peindre = () => affiches.forEach((a) => a.canvas.clientWidth > 0 && peindreAffiche(a.jeu, a.canvas));
    peindre();
    addEventListener('resize', peindre);
    return () => removeEventListener('resize', peindre);
  };
