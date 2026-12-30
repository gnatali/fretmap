<script lang="ts" module>
  export type Destination = 'mode1' | 'mode2' | 'accordeur' | 'statistiques' | 'reglages';
</script>

<script lang="ts">
  import { COMBATS } from '../../jeux/duel/regles';
  import { installation } from '../../installation.svelte';
  import { TEXTES } from '../textes';

  interface Props {
    /** Combats gagnés au duel du mode 1, en notes naturelles. */
    gardiens: number;
    /** Niveau atteint au mode 2. */
    niveauMode2: number;
    onAller: (destination: Destination) => void;
  }

  let { gardiens, niveauMode2, onAller }: Props = $props();

  // Ordre de la spec §7.
  const entrees: Destination[] = ['mode1', 'mode2', 'accordeur', 'statistiques', 'reglages'];
</script>

<header>
  <h1>{TEXTES.titre}</h1>
  <p class="sous-titre">{TEXTES.sousTitre}</p>
  <p class="niveau">{TEXTES.niveauxAtteints(gardiens, COMBATS.length, niveauMode2)}</p>
</header>

<nav aria-label="Écrans">
  <ul>
    {#each entrees as destination (destination)}
      <li>
        <button type="button" onclick={() => onAller(destination)}>
          <span class="titre">{TEXTES.entrees[destination].titre}</span>
          <span class="description">{TEXTES.entrees[destination].description}</span>
        </button>
      </li>
    {/each}
  </ul>
</nav>

{#if installation.possible}
  <p class="installer">
    <button type="button" class="principal" onclick={() => void installation.installer()}>
      {TEXTES.installation.bouton}
    </button>
  </p>
{/if}

<p class="poc"><a href="./poc/">{TEXTES.lienPoc}</a></p>

<style>
  header {
    margin-bottom: 1.5rem;
  }
  h1 {
    margin: 0;
    font-size: 2rem;
  }
  .sous-titre {
    margin: 0.25rem 0 0;
    color: var(--discret);
  }
  .niveau {
    margin: 0.5rem 0 0;
    font-weight: 600;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.75rem;
  }
  nav button {
    width: 100%;
    min-height: 44px;
    display: grid;
    gap: 0.125rem;
    padding: 0.875rem 1rem;
    text-align: left;
    font: inherit;
    color: var(--texte);
    background: var(--surface);
    border: 2px solid var(--lien);
    border-radius: 10px;
    cursor: pointer;
  }
  .titre {
    font-weight: 600;
    font-size: 1.125rem;
  }
  .description {
    color: var(--discret);
    font-size: 0.9375rem;
  }
  .installer {
    margin: 1.5rem 0 0;
  }
  .installer button {
    width: 100%;
  }
  .poc {
    margin-top: 1.5rem;
  }
  .poc a {
    display: inline-block;
    min-height: 44px;
    line-height: 44px;
    color: var(--lien);
  }
</style>
