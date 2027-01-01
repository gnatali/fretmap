// Manche tactile en boutons, dans le même sens que l'application : cordes en colonnes, corde 6 à gauche, cases de
// haut en bas. Sert au duel et aux constellations ; l'apparence vient de la feuille de style de chaque jeu.
import { MARQUEURS, NUMEROS_CORDES, type Position } from '../../music/manche';
import { t } from '../../langue';
import { h } from './ui';

export interface Grille {
  el: HTMLElement;
  case(p: Position): HTMLButtonElement;
  toutes: HTMLButtonElement[];
  /** Met une corde en évidence (null : aucune). */
  corde(corde: number | null): void;
}

export function creerGrille(caseMin: number, caseMax: number, onToucher: (p: Position) => void): Grille {
  const el = h('div', { class: 'grille', role: 'group', 'aria-label': t('Manche', 'Fretboard') });
  el.style.setProperty('--rangees', String(caseMax - caseMin + 1));
  const cases = new Map<string, HTMLButtonElement>();
  const tetes = new Map<number, HTMLElement>();
  el.append(h('span', { class: 'coin' }));
  for (const corde of NUMEROS_CORDES) {
    const tete = h('span', { class: 'tete' }, String(corde));
    tetes.set(corde, tete);
    el.append(tete);
  }
  for (let k = caseMin; k <= caseMax; k++) {
    el.append(h('span', { class: `numero${MARQUEURS.includes(k) ? ' repere' : ''}` }, String(k)));
    for (const corde of NUMEROS_CORDES) {
      const position: Position = { corde, case: k };
      const b = h('button', {
        type: 'button',
        class: `case${k === 0 ? ' vide' : ''}`,
        'data-corde': corde,
        'data-case': k,
        'aria-label':
          k === 0
            ? t(`Corde ${corde} à vide`, `String ${corde}, open`)
            : t(`Corde ${corde}, case ${k}`, `String ${corde}, fret ${k}`),
      });
      // Au doigt, dès l'appui (la rapidité compte) ; au clavier, par le clic sans pointeur.
      b.addEventListener('pointerdown', () => onToucher(position));
      b.addEventListener('click', (e) => {
        if (e.detail === 0) onToucher(position);
      });
      cases.set(`${corde}-${k}`, b);
      el.append(b);
    }
  }
  return {
    el,
    case: (p) => cases.get(`${p.corde}-${p.case}`)!,
    toutes: [...cases.values()],
    corde: (corde) => {
      for (const [c, t] of tetes) t.classList.toggle('visee', c === corde);
      for (const b of cases.values()) b.classList.toggle('visee', Number(b.dataset.corde) === corde);
    },
  };
}
/** Relance une animation CSS par classe, puis la retire. */
export function animer(el: HTMLElement, classe: string, ms: number): void {
  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
  setTimeout(() => el.classList.remove(classe), ms);
}
