<script lang="ts">
  import '@fontsource/lexend/latin-400.css';
  import '@fontsource/lexend/latin-700.css';
  import '@fontsource/pixelify-sans/latin-400.css';
  import '@fontsource/pixelify-sans/latin-700.css';
  import '@fontsource/audiowide/latin-400.css';
  import '@fontsource/cormorant-upright/latin-600.css';
  import '../../jeux/styles.css';
  import { onMount } from 'svelte';
  import type { EtatApp } from '../../etat.svelte';
  import { ecranAccueil } from '../../jeux/accueil';
  import { ecranCiel } from '../../jeux/ciel/ecran';
  import { exporterJournalJeux, nomFichierJournalJeux } from '../../jeux/commun/journal';
  import type { Jeu } from '../../jeux/commun/progression';
  import { Sons } from '../../jeux/commun/sons';
  import { definirNotation, nouvelleRacine, type App, type Ecran } from '../../jeux/commun/ui';
  import { ecranDuel } from '../../jeux/duel/ecran';
  import { ecranRoute } from '../../jeux/route/ecran';
  import { telecharger } from '../telecharger';

  // Mode 1 (spec §5.1) : accueil des trois jeux, puis le jeu choisi. Les jeux dessinent eux-mêmes leurs écrans (canvas
  // et DOM, `src/jeux/`) ; ce composant les relie à l'état de l'application.
  interface Props {
    etat: EtatApp;
    onQuitter: () => void;
    onChute: () => void;
  }
  let { etat, onQuitter, onChute }: Props = $props();
  let cadre: HTMLDivElement;

  const ECRANS: Record<Jeu, Ecran> = { duel: ecranDuel, route: ecranRoute, ciel: ecranCiel };

  onMount(() => {
    definirNotation(etat.progression.reglages.notation);
    // Copie de travail : les jeux la modifient, `sauver` la range dans l'état.
    const progression = $state.snapshot(etat.progression.jeux) as App['progression'];
    const sons = new Sons();
    sons.actif = progression.son;
    let fermer = () => {};
    let quitte = false;
    const afficher = (jeu: Jeu | null) => {
      fermer();
      fermer = (jeu ? ECRANS[jeu] : ecranAccueil(afficher))(nouvelleRacine(cadre), app);
    };
    const app: App = {
      progression,
      sons,
      sauver: () => etat.sauverJeux(progression),
      accueil: () => afficher(null),
      quitter: onQuitter,
      ouvrirChute: onChute,
      statistique: (position, juste, tempsMs) =>
        etat.enregistrer({ mode: 1, position, juste, tempsMs, date: new Date() }),
      ranger: (partie) => void etat.ajouterAuJournalJeux(partie),
      exporterJournal: () => {
        const date = new Date();
        telecharger(nomFichierJournalJeux(date), exporterJournalJeux(etat.journalJeux(), date));
      },
      nombreParties: () => etat.journalJeux().length,
    };
    // Les dessins utilisent les polices : les attendre, sans bloquer si elles manquent.
    const polices = ['16px Lexend', '700 16px Lexend', '700 16px "Pixelify Sans"', '16px Audiowide'];
    void Promise.race([
      Promise.all(polices.map((f) => document.fonts?.load(f))),
      new Promise((fini) => setTimeout(fini, 1500)),
    ])
      .catch(() => {})
      .then(() => {
        if (!quitte) afficher(null);
      });
    return () => {
      quitte = true;
      fermer();
      sons.fermer();
    };
  });
</script>

<div class="jeux" bind:this={cadre}></div>
