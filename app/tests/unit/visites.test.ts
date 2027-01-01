// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { compterVisites } from '../../src/visites';

const script = () => document.querySelector<HTMLScriptElement>('script[data-goatcounter]');

describe('compteur de visites', () => {
  afterEach(() => script()?.remove());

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
});
