<script lang="ts">
  import { EtatApp } from './etat.svelte';
  import { COMBATS } from './jeux/duel/regles';
  import type { Stockage } from './progression/stockage';
  import Accordeur from './ui/ecrans/Accordeur.svelte';
  import Accueil, { type Destination } from './ui/ecrans/Accueil.svelte';
  import Jeux from './ui/ecrans/Jeux.svelte';
  import Mode1 from './ui/ecrans/Mode1.svelte';
  import Mode2 from './ui/ecrans/Mode2.svelte';
  import Reglages from './ui/ecrans/Reglages.svelte';
  import Statistiques from './ui/ecrans/Statistiques.svelte';

  interface Props {
    /** Stockage de la progression ; localStorage par défaut (injectable pour les tests). */
    stockage?: Stockage | null;
    /** POC de la nouvelle page d'accueil (l'écran des trois jeux) : adresse `?accueil=nouveau`, ou build du POC. */
    nouvelAccueil?: boolean;
  }

  let {
    stockage,
    nouvelAccueil = import.meta.env.VITE_ACCUEIL === 'nouveau' ||
      new URLSearchParams(location.search).get('accueil') === 'nouveau',
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  const etat = new EtatApp(stockage);

  // Routage simple entre écrans (spec §7).
  type Ecran = 'accueil' | 'chute' | Destination;
  let ecran = $state<Ecran>('accueil');
  const accueil = () => (ecran = 'accueil');
</script>

<main>
  {#if ecran === 'mode1'}
    <Jeux {etat} onQuitter={accueil} onChute={() => (ecran = 'chute')} />
  {:else if ecran === 'chute'}
    <Mode1 {etat} onQuitter={() => (ecran = 'mode1')} />
  {:else if ecran === 'mode2'}
    <Mode2 {etat} onQuitter={accueil} />
  {:else if ecran === 'accordeur'}
    <Accordeur {etat} onQuitter={accueil} />
  {:else if ecran === 'statistiques'}
    <Statistiques {etat} onQuitter={accueil} />
  {:else if ecran === 'reglages'}
    <Reglages {etat} onQuitter={accueil} />
  {:else if nouvelAccueil}
    <Jeux {etat} onQuitter={accueil} onChute={() => (ecran = 'chute')} onOuvrir={(d) => (ecran = d)} />
  {:else}
    <Accueil
      gardiens={COMBATS.filter((c) => etat.progression.jeux.duel[c.id]).length}
      niveauMode2={etat.progression.avancement[2].niveauAtteint}
      onAller={(d) => (ecran = d)}
    />
  {/if}
</main>
