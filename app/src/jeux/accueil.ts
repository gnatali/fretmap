// Accueil des trois jeux : rang, série, défi du jour, affiches et carte de ce que le joueur sait.
import { partSue } from './commun/maitrise';
import { JEUX, jourDe, rangDe, serieEnCours, type Jeu } from './commun/progression';
import { boutonIcone, boutonSon, h, icone, type Ecran, nomCourt } from './commun/ui';
import { NUMEROS_CORDES, noteDePosition, positions } from '../music/manche';
import { COMBATS } from './duel/regles';
import { dessinerDecor } from './duel/decor';
import { dessinerHeros, dessinerMonstre } from './duel/sprites';
import { Course } from './route/regles';
import { SceneCourse } from './route/scene';
import { SceneCiel, vignette } from './ciel/scene';

export const JEU: Record<Jeu, { titre: string; exercice: string; genre: string }> = {
  duel: { titre: 'Les Gardiens du manche', exercice: 'Trouver la case d’une note', genre: 'Duel contre des monstres' },
  route: { titre: 'Néon Drive', exercice: 'Nommer la note d’une case', genre: 'Course à toute vitesse' },
  ciel: { titre: 'Ciel de cordes', exercice: 'Trouver une note partout', genre: 'Constellations à allumer' },
};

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

/** Ce que l'accueil du mode 1 montre en plus quand il sert de page d'accueil du site (POC, `?accueil=nouveau`). */
export interface AccueilSite {
  niveauMode2: number;
  ouvrir(ecran: 'mode2' | 'accordeur' | 'statistiques' | 'reglages'): void;
  /** Bouton d'installation, montré ou caché par l'application selon le navigateur. */
  installer: HTMLElement;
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
    h('h2', {}, 'Avec ta guitare'),
    h(
      'div',
      {},
      outil('micro', 'Jouer les notes', `Le micro reconnaît la note jouée. Niveau ${site.niveauMode2}`, 'mode2'),
      outil('diapason', 'Accordeur', 'Accorde tes six cordes', 'accordeur'),
    ),
  );
}

export const ecranAccueil =
  (aller: (jeu: Jeu) => void, site: AccueilSite | null = null): Ecran =>
  (racine, app) => {
    const p = app.progression;
    const maintenant = new Date();
    const serie = serieEnCours(p, maintenant);
    const faits = p.defi.jour === jourDe(maintenant) ? p.defi.faits : [];
    const rang = rangDe(p.points);
    const avancees: Record<Jeu, string> = {
      duel: `Gardiens vaincus : ${COMBATS.filter((c) => p.duel[c.id]).length} sur ${COMBATS.length}`,
      route: p.route.record > 0 ? `Record : ${p.route.record.toLocaleString('fr-FR')}` : 'Pas encore de record',
      ciel: `Constellations : ${Object.keys(p.ciel).length} sur 12`,
    };
    const affiches = JEUX.map((jeu) => {
      const canvas = h('canvas', { 'aria-hidden': 'true' });
      const el = h(
        'button',
        { type: 'button', class: `affiche ${jeu}`, onclick: () => aller(jeu) },
        canvas,
        h(
          'span',
          { class: 'texte' },
          h('strong', {}, JEU[jeu].titre),
          h('span', {}, JEU[jeu].exercice),
          h('small', {}, avancees[jeu]),
        ),
        faits.includes(jeu) && h('span', { class: 'fait' }, icone('coche'), 'Fait aujourd’hui'),
      );
      return { jeu, canvas, el };
    });

    const toutes = positions();
    const total = toutes.reduce((s, q) => s + partSue(p.maitrise, q), 0) / toutes.length;
    const carte = h('div', {
      class: 'carte-manche',
      role: 'img',
      'aria-label': `Manche su à ${Math.round(total * 100)} %`,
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
        !site && boutonIcone('retour', 'Retour à l’accueil', app.quitter),
        site
          ? h('div', { class: 'titre-site' }, h('h1', {}, 'Fretmap'), h('p', {}, 'Les notes du manche, en jouant'))
          : h('h1', {}, 'Mode 1'),
        boutonSon(app),
        site && boutonIcone('reglages', 'Réglages', () => site.ouvrir('reglages')),
      ),
      h(
        'section',
        { class: 'joueur' },
        h(
          'p',
          {},
          h('strong', {}, rang.nom),
          h('span', {}, rang.suivant ? `${p.points} sur ${rang.suivant} points` : `${p.points} points`),
        ),
        h('div', { class: 'jauge' }, jauge),
        h(
          'p',
          { class: 'defi-jour' },
          h(
            'span',
            {},
            faits.length === 3
              ? 'Défi du jour réussi, à demain !'
              : `Défi du jour : joue aux trois jeux (${faits.length} sur 3)`,
          ),
          h('span', {}, serie > 0 ? `${serie} jour${serie > 1 ? 's' : ''} de suite` : 'Commence ta série'),
        ),
      ),
      h('nav', { 'aria-label': 'Jeux' }, ...affiches.map((a) => a.el)),
      ...(site ? [avecGuitare(site)] : []),
      h(
        'section',
        { class: 'savoir' },
        h('h2', {}, 'Ton manche'),
        h(
          'div',
          {},
          carte,
          h(
            'div',
            { class: 'legende' },
            h('strong', {}, `${Math.round(total * 100)} %`),
            h('p', {}, 'Une case se colore quand tu sais la trouver, la nommer et la repérer.'),
            h(
              'p',
              {},
              'Elle ne se remplit pas en un jour : les notes sues reviennent après 12 heures, 3 jours, une semaine, puis 3 semaines.',
            ),
          ),
        ),
        site &&
          h(
            'button',
            { type: 'button', class: 'action', onclick: () => site.ouvrir('statistiques') },
            'Voir mes statistiques',
          ),
      ),
    );
    racine.append(
      h(
        'section',
        { class: 'aussi' },
        site?.installer,
        !site && h('button', { type: 'button', class: 'action', onclick: app.ouvrirChute }, 'Notes qui tombent'),
        !site && h('p', {}, 'L’ancien jeu du mode 1, avec ses niveaux et ses records.'),
        h(
          'button',
          { type: 'button', class: 'action', disabled: app.nombreParties() === 0, onclick: app.exporterJournal },
          'Exporter le journal des jeux',
        ),
      ),
    );
    const peindre = () => affiches.forEach((a) => a.canvas.clientWidth > 0 && peindreAffiche(a.jeu, a.canvas));
    peindre();
    addEventListener('resize', peindre);
    return () => removeEventListener('resize', peindre);
  };
