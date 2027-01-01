// Écrans de la course : départ, conduite, résultat.
import { apprendre, poidsTirage, souvenirDe } from '../commun/maitrise';
import { Carnet } from '../commun/journal';
import { finirPartie } from '../commun/progression';
import {
  boutonIcone,
  boutonSon,
  h,
  icone,
  lancerBoucle,
  nomDouble,
  ouvrirPause,
  type App,
  type Ecran,
  nomCourt,
  listePositions,
} from '../commun/ui';
import { noteDePosition, type Position } from '../../music/manche';
import { BOUCLIERS, Course, PORTES_PAR_SECTEUR, RAPIDE_MS, notesDuSecteur, type EvenementCourse } from './regles';
import { nombre, t } from '../../langue';
import { SceneCourse, VOIES } from './scene';

const nomA = (p: Position) => nomCourt(noteDePosition(p).nom);

export const ecranRoute: Ecran = (racine, app) => {
  let fermer = () => {};
  const jouer = (secteur: number) => {
    fermer();
    app.sons.reveiller();
    fermer = conduire(racine, app, secteur, depart, jouer);
  };
  const depart = () => {
    fermer();
    const { record, secteur } = app.progression.route;
    const canvas = h('canvas', { class: 'scene', 'aria-hidden': 'true' });
    const scene = new SceneCourse(canvas);
    scene.vitrine = true;
    const vitrine = new Course(secteur, Infinity);
    const boucle = lancerBoucle((t, dt) => scene.dessiner(vitrine, t, dt));
    fermer = () => boucle.arreter();
    racine.className = 'ecran route depart';
    racine.replaceChildren(
      canvas,
      h(
        'header',
        { class: 'barre' },
        boutonIcone('retour', t('Accueil', 'Home'), app.accueil),
        h('h1', {}, t('Néon Drive', 'Neon Drive')),
        boutonSon(app),
      ),
      h(
        'div',
        { class: 'panneau' },
        h(
          'p',
          { class: 'intro' },
          t(
            'Une case s’allume sur le manche. Fonce dans la porte qui porte le nom de sa note. Répondre tôt déclenche le turbo.',
            'A fret lights up on the neck. Race through the gate that bears the name of its note. Answer early to fire the turbo.',
          ),
        ),
        record > 0 && h('p', { class: 'record' }, t('Record : ', 'Record: ') + nombre(record)),
        h(
          'button',
          { type: 'button', class: 'action', onclick: () => jouer(secteur) },
          secteur > 1 ? t(`Partir du secteur ${secteur}`, `Start at sector ${secteur}`) : t('Démarrer', 'Start'),
        ),
        secteur > 1 &&
          h(
            'button',
            { type: 'button', class: 'action discrete', onclick: () => jouer(1) },
            t('Repartir des cordes à vide', 'Start again from open strings'),
          ),
      ),
    );
  };
  depart();
  return () => fermer();
};

function conduire(
  racine: HTMLElement,
  app: App,
  secteurDepart: number,
  retour: () => void,
  rejouer: (s: number) => void,
) {
  const { sons, progression } = app;
  const { maitrise } = progression;
  const canvas = h('canvas', { class: 'scene', 'aria-hidden': 'true' });
  const scene = new SceneCourse(canvas);
  const jeu = new Course(
    secteurDepart,
    900,
    (p) => poidsTirage(maitrise, 'nommer', p, Date.now()),
    (p) => souvenirDe(maitrise, 'nommer', p).essais === 0,
  );
  const score = h('strong', { class: 'score' });
  const multi = h('span', { class: 'multi' });
  const boucliers = h('span', { class: 'boucliers', role: 'img' });
  const avance = h('i');
  const annonce = h('p', { class: 'annonce-course', 'aria-live': 'polite' });
  const voies = VOIES.map((c, i) => {
    const b = h('button', { type: 'button', class: 'voie', 'aria-label': t(`Voie ${i + 1}`, `Lane ${i + 1}`) });
    b.style.setProperty('--neon', c);
    b.addEventListener('pointerdown', () => choisir(i));
    b.addEventListener('click', (e) => {
      if (e.detail === 0) choisir(i);
    });
    return b;
  });
  const manquees = new Map<string, Position>();
  const carnet = new Carnet('route', { secteur: secteurDepart }, app.ranger);
  /** Porte en cours, gardée après son passage pour le journal. */
  let derniere = jeu.porte;
  let basse = 40;
  let pas = -1;
  let prochainPas = 0;
  let finMs = Infinity;

  const choisir = (i: number) => {
    if (boucle.pause || !jeu.choisir(i, boucle.t)) return;
    sons.turbo();
    voies.forEach((v, k) => v.classList.toggle('choisie', k === i));
  };
  const touche = (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.key === 'Escape' || e.key === 'p') pause();
    const i = ['1', '2', '3'].indexOf(e.key);
    const fleche = ['ArrowLeft', 'ArrowUp', 'ArrowRight'].indexOf(e.key);
    if (i >= 0 || fleche >= 0) choisir(Math.max(i, fleche));
  };
  const pause = () => {
    if (!jeu.terminee) ouvrirPause(racine, boucle, retour);
  };

  const boucle = lancerBoucle((t, dt) => {
    if (!boucle.pause) {
      traiter(jeu.avancer(t));
      if (!jeu.terminee) musique(t);
      if (t >= finMs) {
        finMs = Infinity;
        conclure();
      }
    }
    scene.dessiner(jeu, t, dt);
  });
  /** Batterie qui accélère avec les secteurs ; la basse joue la dernière note trouvée : la musique vient du joueur. */
  const musique = (t: number) => {
    if (t < prochainPas) return;
    const croche = 30_000 / (96 + jeu.secteur * 4);
    prochainPas = Math.max(prochainPas + croche, t);
    pas = (pas + 1) % 8;
    if (pas % 4 === 0) sons.grosseCaisse();
    if (pas % 2 === 1) sons.charley();
    if (pas !== 0) sons.basse(basse + (pas === 6 ? 12 : 0));
  };

  const peindre = () => {
    score.textContent = nombre(jeu.score);
    multi.textContent = `×${jeu.multiplicateur}`;
    multi.dataset.n = String(jeu.multiplicateur);
    avance.style.transform = `scaleX(${jeu.dansSecteur / PORTES_PAR_SECTEUR})`;
    boucliers.setAttribute('aria-label', t(`${jeu.boucliers} boucliers`, `${jeu.boucliers} shields`));
    boucliers.replaceChildren(
      ...Array.from({ length: BOUCLIERS }, (_, i) => {
        const b = icone('bouclier', true);
        if (i >= jeu.boucliers) b.classList.add('perdu');
        return b;
      }),
    );
  };
  const vider = () => {
    for (const v of voies) {
      v.replaceChildren();
      v.classList.remove('choisie', 'montree');
      delete v.dataset.bonne;
    }
  };

  const traiter = (evenements: EvenementCourse[]) => {
    for (const e of evenements) {
      if (e.type === 'porte') {
        const porte = (derniere = jeu.porte!);
        annonce.textContent = porte.decouverte ? t('Nouvelle note : ', 'New note: ') + nomA(porte.position) : '';
        scene.holo = {
          position: porte.position,
          nom: porte.decouverte,
          couleur: porte.decouverte ? '#ffd23f' : '#ffffff',
        };
        voies.forEach((v, i) => {
          v.replaceChildren(nomDouble(porte.noms[i]!));
          v.setAttribute('aria-label', t('Voie', 'Lane') + ` ${i + 1}${t(' :', ':')} ${nomCourt(porte.noms[i]!)}`);
          v.classList.remove('choisie');
          v.classList.toggle('montree', porte.decouverte && i === porte.bonne);
          delete v.dataset.bonne;
          if (i === porte.bonne) v.dataset.bonne = '';
        });
      } else if (e.type === 'juste') {
        carnet.noter(e.position, true, boucle.t, e.tempsMs, noteDePosition(e.position).nom);
        apprendre(maitrise, 'nommer', e.position, { juste: true, rapide: e.tempsMs <= RAPIDE_MS }, Date.now());
        const note = noteDePosition(e.position);
        basse = 36 + (note.midi % 12);
        sons.note(note.midi, 'neon');
        sons.note(note.midi, 'guitare', 0.6);
        scene.reussite(`${e.rapide ? t('Turbo ! ', 'Turbo! ') : ''}+${e.points}`, VOIES[jeu.voie]!);
        vider();
      } else if (e.type === 'choc') {
        const { noms, debutMs } = derniere!;
        carnet.noter(e.position, false, boucle.t, boucle.t - debutMs, e.choix === null ? null : noms[e.choix]!);
        apprendre(maitrise, 'nommer', e.position, { juste: false, rapide: false }, Date.now());
        manquees.set(`${e.position.corde}-${e.position.case}`, e.position);
        sons.coup();
        scene.choc();
        scene.holo = { position: e.position, nom: true, couleur: '#ff6f8c' };
        annonce.textContent = t('C’était ', 'It was ') + nomA(e.position);
        vider();
      } else if (e.type === 'secteur') {
        sons.accord([64, 68, 71, 76], 'neon');
        annonce.textContent = t(
          `Secteur ${e.secteur} ! ${e.nouvelles.length > 0 ? `${e.nouvelles.length} nouvelles notes` : ''}`,
          `Sector ${e.secteur}! ${e.nouvelles.length > 0 ? `${e.nouvelles.length} new notes` : ''}`,
        );
      } else finMs = boucle.t + 1300;
    }
    if (evenements.length > 0) peindre();
  };

  const conclure = () => {
    const r = progression.route;
    const nouveau = jeu.score > r.record;
    r.record = Math.max(r.record, jeu.score);
    r.secteur = Math.max(r.secteur, jeu.secteurMax);
    const points = Math.round(jeu.score / 20);
    const jour = finirPartie(progression, 'route', points, new Date());
    carnet.clore({ score: jeu.score, secteur: jeu.secteur, justes: jeu.justes, meilleureSerie: jeu.meilleureSerie });
    app.sauver();
    racine.append(
      h(
        'div',
        { class: 'voile', role: 'dialog', 'aria-label': t('Résultat', 'Result') },
        h('h2', {}, nouveau ? t('Nouveau record !', 'New record!') : t('Fin de la course', 'Race over')),
        h('p', { class: 'grand' }, nombre(jeu.score)),
        !nouveau &&
          h(
            'p',
            {},
            t(
              `Il manquait ${nombre(r.record - jeu.score + 1)} points pour battre ton record.`,
              `You were ${nombre(r.record - jeu.score + 1)} points short of a new record.`,
            ),
          ),
        h(
          'p',
          {},
          t(
            `Secteur ${jeu.secteur} (${notesDuSecteur(jeu.secteur).length} notes), ${jeu.justes} portes, meilleure série ${jeu.meilleureSerie}, +${points} points`,
            `Sector ${jeu.secteur} (${notesDuSecteur(jeu.secteur).length} notes), gates: ${jeu.justes}, best streak ${jeu.meilleureSerie}, +${points} points`,
          ),
        ),
        manquees.size > 0 &&
          h('p', { class: 'revoir' }, t('À revoir : ', 'To review: '), listePositions([...manquees.values()])),
        jour.defiReussi && h('p', { class: 'defi' }, t('Défi du jour réussi !', 'Daily challenge complete!')),
        h(
          'button',
          { type: 'button', class: 'action', onclick: () => rejouer(Math.max(1, jeu.secteur - 1)) },
          t('Repartir', 'Go again'),
        ),
        h('button', { type: 'button', class: 'action discrete', onclick: retour }, t('Retour', 'Back')),
      ),
    );
    racine.querySelector<HTMLButtonElement>('.voile .action')?.focus();
  };

  document.addEventListener('keydown', touche);
  racine.className = 'ecran route en-jeu';
  racine.replaceChildren(
    canvas,
    h('div', { class: 'haut' }, boutonIcone('pause', 'Pause', pause), score, multi, boucliers),
    h('div', { class: 'secteur' }, avance),
    annonce,
    h('div', { class: 'voies' }, ...voies),
  );
  peindre();
  return () => {
    boucle.arreter();
    carnet.clore();
    app.sauver();
    document.removeEventListener('keydown', touche);
  };
}
