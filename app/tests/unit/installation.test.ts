// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import App from '../../src/App.svelte';
import { TEXTES } from '../../src/ui/textes';
import { stockageMemoire } from './memoire';

const bouton = () => screen.queryByRole('button', { name: TEXTES.installation.bouton });

describe('installation', () => {
  it('propose le bouton quand le navigateur le permet, puis le retire', async () => {
    render(App, { stockage: stockageMemoire() });
    await screen.findByRole('heading', { level: 1 });
    expect(bouton()).toBeNull();

    const prompt = vi.fn(async () => {});
    const invitation = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
    window.dispatchEvent(invitation);
    await tick();
    expect(invitation.defaultPrevented).toBe(true);
    await fireEvent.click(bouton()!);
    expect(prompt).toHaveBeenCalledOnce();
    expect(bouton()).toBeNull();

    // Installation refusée : les réglages disent comment faire ; acceptée : ils le confirment.
    await fireEvent.click(screen.getByRole('button', { name: TEXTES.reglages.titre }));
    expect(screen.getByText(TEXTES.installation.aide)).toBeTruthy();
    window.dispatchEvent(new Event('appinstalled'));
    await tick();
    expect(screen.getByText(TEXTES.installation.faite)).toBeTruthy();
  });
});
