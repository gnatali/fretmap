// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { definirLangue } from '../../src/langue';
import { compterVisites } from '../../src/visites';

const script = () => document.querySelector<HTMLScriptElement>('script[data-goatcounter]');

describe('compteur de visites', () => {
  afterEach(() => {
    script()?.remove();
    delete window.goatcounter;
    definirLangue('fr');
  });

  it('ne charge rien sans code', () => {
    compterVisites('', 'gnatali.github.io');
    expect(script()).toBeNull();
  });

  it('ne charge rien hors du site public', () => {
    compterVisites('essai', 'localhost');
    expect(script()).toBeNull();
  });

  it('charge le script vérifié sur le site public', () => {
    compterVisites('essai', 'gnatali.github.io');
    expect(script()?.dataset.goatcounter).toBe('https://essai.goatcounter.com/count');
    expect(script()?.integrity).toMatch(/^sha384-/);
  });

  it('compte la langue de l’interface une fois le script chargé', () => {
    compterVisites('essai', 'gnatali.github.io');
    definirLangue('en');
    const count = vi.fn();
    window.goatcounter = { count };
    script()!.dispatchEvent(new Event('load'));
    expect(count).toHaveBeenCalledExactlyOnceWith({
      path: 'interface-en',
      title: 'Interface : English',
      event: true,
    });
  });
});
