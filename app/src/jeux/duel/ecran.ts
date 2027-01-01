// Écrans du duel : carte des trois mondes, combat, résultat.
import { apprendre, poidsTirage } from '../commun/maitrise';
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
  listePositions,
  remonter,
} from '../commun/ui';
import { noteDePosition, type Position } from '../../music/manche';
import {
  COEURS,
  COMBATS,
  Duel,
  MONDES,
  combatOuvert,
  type Affrontement,
  type Combat,
  type EvenementDuel,
} from './regles';
import { DuelBoss, TEMPS_ENTREE } from './boss';
import { jouerAir } from './melodies';
import { SceneDuel, teinter } from './scene';
import { t } from '../../langue';
import { nomDe } from './noms';
import { dessinerDecor } from './decor';
import { dessinerMonstre } from './sprites';

/** Notes d'une phrase de boss affichées à la fois. */
const NOTES_PAR_PAGE = 4;
/** Écart entre les répétitions d'une note de la mélodie, jouées d'une seule touche. */
const REPETITION_MS = 170;
const titreAir = (jeu: DuelBoss) => t(jeu.melodie.titre, jeu.melodie.titreAnglais);

const nomA = (p: Position) => nomCourt(noteDePosition(p).nom);

export const ecranDuel: Ecran = (racine, app) => {
  let fermer = () => {};
  let dieses = false;
  const carte = () => {
    fermer();
    fermer = () => {};
    racine.className = 'ecran duel';
    const { duel } = app.progression;
    const cle = (c: Combat) => c.id + (dieses ? '#' : '');
    racine.replaceChildren(
      h(
        'header',
        { class: 'barre' },
        boutonIcone('retour', t('Accueil', 'Home'), app.accueil),
        h('h1', {}, t('Les Gardiens du manche', 'Guardians of the Fretboard')),
        boutonSon(app),
      ),
      h(
        'p',
        { class: 'intro' },
        t(
          'Un monstre réclame une note : touche sa case pour lancer le sort. Plus tu es rapide, plus il a mal.',
          'A monster calls for a note: touch its fret to cast the spell. The faster you are, the harder it hits.',
        ),
      ),
      h(
        'div',
        { class: 'bascule', role: 'group', 'aria-label': 'Notes' },
        ...[false, true].map((d) =>
          h(
            'button',
            { type: 'button', 'aria-pressed': String(d === dieses), onclick: () => ((dieses = d), carte()) },
            d ? t('Avec les dièses', 'With sharps') : t('Notes naturelles', 'Natural notes'),
          ),
        ),
      ),
      ...MONDES.map((monde, m) => {
        const fond = dessinerDecor(m, 137, 56);
        fond.className = 'fond';
        return h(
          'section',
          { class: 'monde' },
          fond,
          h(
            'h2',
            {},
            nomDe(monde),
            h(
              'small',
              {},
              t(`cases ${monde.caseMin} à ${monde.caseMax}`, `frets ${monde.caseMin} to ${monde.caseMax}`),
            ),
          ),
          h(
            'div',
            { class: 'combats' },
            ...COMBATS.map((c, i) => ({ c, i }))
              .filter(({ c }) => c.monde === m)
              .map(({ c, i }) => {
                const ouvert = combatOuvert(i, duel, dieses);
                const image = teinter(dessinerMonstre(c.monstre), c.teinte);
                return h(
                  'button',
                  {
                    type: 'button',
                    class: `combat${c.boss ? ' boss' : ''}`,
                    disabled: !ouvert,
                    'aria-label': ouvert
                      ? t(`Combattre ${nomDe(c)}`, `Fight ${nomDe(c)}`)
                      : t(`${nomDe(c)}, verrouillé`, `${nomDe(c)}, locked`),
                    onclick: () => combat(c),
                  },
                  image,
                  ouvert ? rangeeEtoiles(duel[cle(c)] ?? 0) : icone('cadenas'),
                );
              }),
          ),
        );
      }),
    );
    remonter(racine);
  };

  const combat = (c: Combat) => {
    fermer();
    app.sons.reveiller();
    fermer = lancerCombat(racine, app, c, dieses, carte, combat);
  };
  carte();
  return () => fermer();
};

function lancerCombat(
  racine: HTMLElement,
  app: App,
  combat: Combat,
  dieses: boolean,
  carte: () => void,
  rejouer: (c: Combat) => void,
): () => void {
  const { sons, progression } = app;
  const canvas = h('canvas', { class: 'scene', 'aria-hidden': 'true' });
  const coeurs = h('span', { class: 'coeurs', role: 'img' });
  const vie = h('i');
  const temps = h('i');
  const serie = h('span', { class: 'serie' });
  const demande = h('div', { class: 'demande', 'aria-live': 'polite' });
  const jauge = h('div', { class: 'temps' }, temps);
  const phase = h('div', { class: 'phase' });
  const grilleDe = (monde: number) =>
    creerGrille(MONDES[monde]!.caseMin, MONDES[monde]!.caseMax, (p) => {
      if (!boucle.pause) traiter(jeu.toucher(p, boucle.t));
    });
  // Un boss commence dans la zone du premier monde, et change de zone d'une étape à l'autre.
  let zone = combat.boss ? 0 : combat.monde;
  let grille = grilleDe(zone);
  const scene = new SceneDuel(canvas, combat);
  const manquees = new Map<string, Position>();
  const carnet = new Carnet('duel', { combat: combat.id, dieses, ...(combat.boss && { melodie: true }) }, app.ranger);
  /** Début de la réponse en cours : note demandée, ou dernière erreur. */
  let depuisMs = 0;
  const noter = (attendue: Position, juste: boolean, touchee: Position | null) => {
    const tempsMs = boucle.t - depuisMs;
    depuisMs = boucle.t;
    carnet.noter(attendue, juste, boucle.t, tempsMs, touchee);
    app.statistique(attendue, juste, tempsMs);
  };
  let erreurSurNote = false;
  /** Boss : réponses rapides, qui rapportent des points au lieu de dégâts. */
  let rapides = 0;
  let finMs = Infinity;
  let bilan: Extract<EvenementDuel, { type: 'fin' }> | null = null;

  /** Notes de la mélodie à faire entendre, à l'heure du jeu : elles s'arrêtent avec la pause. */
  let air: { midi: number; aMs: number }[] = [];
  const programmer = (notes: readonly { midi: number; aMs: number }[], debutMs: number) => {
    air = notes.map((n) => ({ midi: n.midi, aMs: debutMs + n.aMs }));
  };

  const boucle = lancerBoucle((t, dt) => {
    if (!boucle.pause) {
      while (air.length > 0 && air[0]!.aMs <= t) sons.note(air.shift()!.midi);
      traiter(jeu.avancer(t));
      if (t >= finMs) {
        finMs = Infinity;
        conclure();
      }
    }
    const reste = jeu.tempsRestant(t);
    temps.style.transform = `scaleX(${reste})`;
    jauge.classList.toggle('urgent', reste < 0.35);
    scene.solo = jeu.enSolo && !jeu.terminee;
    scene.dessiner(t, dt);
  });
  const poids = (p: Position) => poidsTirage(progression.maitrise, 'placer', p, Date.now());
  const boss = combat.boss ? new DuelBoss(combat, dieses, 700, poids) : null;
  const jeu: Affrontement = boss ?? new Duel(combat, dieses, 700, poids);
  const memoriser = (p: Position, juste: boolean, rapide: boolean) =>
    apprendre(progression.maitrise, 'placer', p, { juste, rapide }, Date.now());

  const peindreEtat = () => {
    coeurs.replaceChildren(
      ...Array.from({ length: COEURS }, (_, i) => {
        const c = icone('coeur', true);
        if (i >= jeu.coeurs) c.classList.add('perdu');
        return c;
      }),
    );
    coeurs.setAttribute('aria-label', t(`${jeu.coeurs} vies`, `${jeu.coeurs} lives`));
    vie.style.transform = `scaleX(${jeu.pv / jeu.pvMax})`;
    serie.textContent =
      jeu.serie >= 2 ? (jeu.enSolo ? t('Solo ! ×', 'Solo! ×') + jeu.serie : t('Série ×', 'Streak ×') + jeu.serie) : '';
    serie.classList.toggle('solo', jeu.enSolo);
  };
  const viser = () => {
    const p = jeu.attendue;
    grille.corde(p?.corde ?? null);
    for (const b of grille.toutes) {
      b.classList.remove('aide');
      delete b.dataset.bonne;
    }
    if (p) grille.case(p).dataset.bonne = '';
  };
  const peindreDemande = () => {
    if (!jeu.question) return;
    // Une phrase se lit par pages : la note à jouer avance de gauche à droite.
    const page = Math.floor(Math.min(jeu.rang, jeu.question.length - 1) / NOTES_PAR_PAGE) * NOTES_PAR_PAGE;
    demande.className = `demande${boss ? ' riff' : ''}`;
    demande.replaceChildren(
      ...jeu.question
        .slice(page, page + NOTES_PAR_PAGE)
        .map((p, i) =>
          h(
            'span',
            { class: `note${page + i < jeu.rang ? ' faite' : page + i === jeu.rang ? ' courante' : ''}` },
            nomDouble(noteDePosition(p).nom),
            h('em', {}, t(`corde ${p.corde}`, `string ${p.corde}`)),
          ),
        ),
    );
    peindrePhase();
  };
  /** Boss : où on en est dans l'air, et la zone du manche. */
  const peindrePhase = () => {
    if (!boss?.etape) return;
    const { genre, monde, numero, touches } = boss.etape;
    const { caseMin, caseMax } = MONDES[monde]!;
    const cases = t(`cases ${caseMin} à ${caseMax}`, `frets ${caseMin} to ${caseMax}`);
    const quoi =
      genre === 'refrain'
        ? t(`Refrain ${numero} sur ${boss.nombreRefrains}`, `Chorus ${numero} of ${boss.nombreRefrains}`)
        : t('Couplet : il attaque', 'Verse: it attacks');
    phase.className = `phase ${genre}`;
    phase.replaceChildren(
      h('span', {}, `${quoi}, ${cases}`),
      h('span', {}, `${Math.min(boss.rang + 1, touches.length)}/${touches.length}`),
    );
  };
  /** Le boss entre en jouant le début de son air. */
  const annoncerAir = () => {
    programmer(jouerAir(boss!.melodie, TEMPS_ENTREE).notes, boucle.t);
    phase.className = 'phase refrain';
    phase.replaceChildren(
      h('span', {}, t('Écoute sa mélodie, puis reprends-la', 'Listen to its tune, then play it back')),
    );
    demande.className = 'demande annonce-air';
    demande.replaceChildren(
      h('strong', {}, titreAir(boss!)),
      h(
        'button',
        {
          type: 'button',
          onclick: () => {
            if (boucle.pause) return;
            air = [];
            boss!.passer(boucle.t);
          },
        },
        t('Passer', 'Skip'),
      ),
    );
  };
  const annoncerEtape = () => {
    const { genre, monde, numero } = boss!.etape!;
    if (monde !== zone) {
      zone = monde;
      const nouvelle = grilleDe(zone);
      grille.el.replaceWith(nouvelle.el);
      grille = nouvelle;
    }
    viser();
    peindrePhase();
    demande.className = `demande annonce-air ${genre}`;
    demande.replaceChildren(
      h(
        'strong',
        {},
        genre === 'couplet'
          ? t('Pare ses attaques !', 'Block its attacks!')
          : numero === boss!.nombreRefrains
            ? t('Dernier refrain !', 'Final chorus!')
            : t('Reprends la mélodie !', 'Play the tune!'),
      ),
    );
  };
  const etiqueter = (p: Position, classe: string, ms: number) => {
    const b = grille.case(p);
    b.replaceChildren(h('span', {}, nomA(p)));
    animer(b, classe, ms);
    setTimeout(() => {
      if (!b.classList.contains(classe)) b.replaceChildren();
    }, ms + 20);
  };

  const traiter = (evenements: EvenementDuel[]) => {
    for (const e of evenements) {
      if (e.type === 'entree') {
        annoncerAir();
      } else if (e.type === 'etape') {
        air = [];
        annoncerEtape();
      } else if (e.type === 'question') {
        depuisMs = boucle.t;
        erreurSurNote = false;
        peindreDemande();
        viser();
      } else if (e.type === 'touche') {
        noter(e.position, true, e.position);
        if (e.propre) memoriser(e.position, true, e.critique);
        const { midi } = noteDePosition(e.position);
        sons.note(midi);
        if (boss) {
          // La mélodie reste nette : les répétitions, et le bruit du sort à la fin d'une phrase seulement.
          programmer(
            Array.from({ length: (e.repetitions ?? 1) - 1 }, (_, i) => ({ midi, aMs: (i + 1) * REPETITION_MS })),
            boucle.t,
          );
          if (e.critique) rapides++;
          if (e.phrase) sons.sort(e.phrase === 'parfaite');
        } else sons.sort(e.critique);
        etiqueter(e.position, 'juste', 600);
        scene.sort(e.degats, boss ? e.phrase === 'parfaite' : e.critique, jeu.pv === 0);
        if (e.soin) animer(coeurs, 'soin', 700);
        erreurSurNote = false;
        peindreDemande();
        viser();
      } else if (e.type === 'erreur') {
        const attendue = jeu.attendue!;
        noter(attendue, false, e.position);
        if (!erreurSurNote) memoriser(attendue, false, false);
        erreurSurNote = true;
        manquees.set(`${attendue.corde}-${attendue.case}`, attendue);
        sons.erreur();
        etiqueter(e.position, 'faux', 900);
        if (e.aide) grille.case(attendue).classList.add('aide');
      } else if (e.type === 'attaque') {
        noter(e.solution, false, null);
        if (!erreurSurNote) memoriser(e.solution, false, false);
        manquees.set(`${e.solution.corde}-${e.solution.case}`, e.solution);
        scene.frapper();
        setTimeout(() => sons.coup(), 250);
        viser();
        etiqueter(e.solution, 'solution', 2000);
        demande.className = 'demande rate';
        demande.replaceChildren(
          h(
            'span',
            {},
            t(
              `${nomA(e.solution)} était à la case ${e.solution.case}`,
              `${nomA(e.solution)} was at fret ${e.solution.case}`,
            ),
          ),
        );
      } else {
        bilan = e;
        scene.ko = !e.victoire;
        finMs = boucle.t + 1500;
        viser();
        demande.replaceChildren();
        phase.replaceChildren();
        if (boss && e.victoire) programmer(jouerAir(boss.melodie).notes, boucle.t + 900);
      }
    }
    if (evenements.length > 0) peindreEtat();
  };

  const conclure = () => {
    const { victoire, etoiles } = bilan!;
    const cle = combat.id + (dieses ? '#' : '');
    const avant = progression.duel[cle] ?? 0;
    const points = jeu.justes * 10 + etoiles * 50 + (combat.boss && victoire ? 100 : 0) + rapides * 5;
    progression.duel[cle] = Math.max(avant, etoiles);
    const jour = finirPartie(progression, 'duel', points, new Date());
    carnet.clore({ victoire, etoiles, coeurs: jeu.coeurs, justes: jeu.justes, erreurs: jeu.erreurs });
    app.sauver();
    // Un boss vaincu laisse entendre son air entier, au bon rythme.
    if (victoire && !boss) sons.accord([52, 59, 64, 68, 71, 76]);
    const suivant = COMBATS[COMBATS.indexOf(combat) + 1];
    racine.append(
      h(
        'div',
        { class: 'voile', role: 'dialog', 'aria-label': t('Résultat', 'Result') },
        h(
          'h2',
          {},
          victoire
            ? t(`${nomDe(combat)} est vaincu !`, `${nomDe(combat)} is defeated!`)
            : t(`${nomDe(combat)} a gagné…`, `${nomDe(combat)} won…`),
        ),
        victoire && rangeeEtoiles(etoiles),
        victoire &&
          boss &&
          h(
            'p',
            { class: 'air' },
            t(
              `Tu as joué « ${titreAir(boss)} », de ${boss.melodie.auteur}`,
              `You played “${titreAir(boss)}” by ${boss.melodie.auteur}`,
            ),
          ),
        h(
          'p',
          {},
          t(
            `${jeu.justes} notes justes, meilleure série ${jeu.meilleureSerie}, +${points} points`,
            `Correct notes: ${jeu.justes}, best streak ${jeu.meilleureSerie}, +${points} points`,
          ),
        ),
        manquees.size > 0 &&
          h(
            'p',
            { class: 'revoir' },
            t('À revoir : ', 'To review: '),
            listePositions([...manquees.values()].slice(0, 5)),
          ),
        jour.defiReussi && h('p', { class: 'defi' }, t('Défi du jour réussi !', 'Daily challenge complete!')),
        victoire &&
          suivant &&
          h(
            'button',
            { type: 'button', class: 'action', onclick: () => rejouer(suivant) },
            t(`Affronter ${nomDe(suivant)}`, `Face ${nomDe(suivant)}`),
          ),
        h(
          'button',
          { type: 'button', class: `action${victoire ? ' discrete' : ''}`, onclick: () => rejouer(combat) },
          victoire ? t('Rejouer', 'Play again') : t('Prendre sa revanche', 'Take revenge'),
        ),
        h(
          'button',
          { type: 'button', class: 'action discrete', onclick: carte },
          t('Retour à la carte', 'Back to the map'),
        ),
      ),
    );
    racine.querySelector<HTMLButtonElement>('.voile .action')?.focus();
  };

  racine.className = 'ecran duel en-jeu';
  racine.replaceChildren(
    h(
      'div',
      { class: 'arene' },
      canvas,
      h(
        'div',
        { class: 'haut' },
        boutonIcone('pause', 'Pause', () => ouvrirPause(racine, boucle, carte)),
        coeurs,
        serie,
      ),
      h('div', { class: 'ennemi' }, h('span', {}, nomDe(combat)), h('div', { class: 'vie' }, vie)),
    ),
    h('div', { class: 'commande' }, boss && phase, demande, jauge),
    grille.el,
  );
  peindreEtat();
  return () => {
    boucle.arreter();
    carnet.clore();
    app.sauver();
  };
}
