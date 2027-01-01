<script lang="ts">
  import { EtatApp } from './etat.svelte';
  import type { Stockage } from './progression/stockage';
  import Accordeur from './ui/ecrans/Accordeur.svelte';
  import AncienAccueil, { type Destination } from './ui/ecrans/AncienAccueil.svelte';
  import Jeux from './ui/ecrans/Jeux.svelte';
  import Mode1 from './ui/ecrans/Mode1.svelte';
  import Mode2 from './ui/ecrans/Mode2.svelte';
  import Reglages from './ui/ecrans/Reglages.svelte';
  import Statistiques from './ui/ecrans/Statistiques.svelte';
  import { appliquerLangue } from './ui/textes';

  interface Props {
    /** Stockage de la progression ; localStorage par défaut (injectable pour les tests). */
    stockage?: Stockage | null;
    /** Ancienne page d'accueil, avec « Notes qui tombent » en mode 1 : adresse `?ancien` (README du dépôt). */
    ancien?: boolean;
  }

  let { stockage, ancien = new URLSearchParams(location.search).has('ancien') }: Props = $props();

  // svelte-ignore state_referenced_locally
  const etat = new EtatApp(stockage);
  appliquerLangue(etat.langue);

  // Routage simple entre écrans (spec §7).
  type Ecran = 'accueil' | Destination;
  let ecran = $state<Ecran>('accueil');
  const accueil = () => (ecran = 'accueil');
</script>

<main>
  {#if ecran === 'mode1'}
    <Mode1 {etat} onQuitter={accueil} />
  {:else if ecran === 'mode2'}
    <Mode2 {etat} onQuitter={accueil} />
  {:else if ecran === 'accordeur'}
    <Accordeur {etat} onQuitter={accueil} />
  {:else if ecran === 'statistiques'}
    <Statistiques {etat} onQuitter={accueil} />
  {:else if ecran === 'reglages'}
    <Reglages {etat} onQuitter={accueil} />
  {:else if ancien}
    <AncienAccueil
      niveaux={{
        1: etat.progression.jeu.niveaux[etat.progression.jeu.difficulte].niveau,
        2: etat.progression.avancement[2].niveauAtteint,
      }}
      difficulteMode1={etat.progression.jeu.difficulte}
      onAller={(d) => (ecran = d)}
    />
  {:else}
    <Jeux {etat} onOuvrir={(d) => (ecran = d)} />
  {/if}
</main>
