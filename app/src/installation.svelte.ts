/** Événement de Chrome, absent des types du DOM : la page peut proposer elle-même l'installation. */
export interface InvitationInstallation extends Event {
  prompt(): Promise<unknown>;
}

/** Installation du site comme une application (spec §7). */
export class Installation {
  /** Le navigateur permet d'ouvrir sa fenêtre d'installation. */
  possible = $state(false);
  /** Application installée, ou page déjà ouverte depuis l'écran d'accueil. */
  faite = $state(false);
  private invitation: InvitationInstallation | null = null;

  constructor(fenetre: Window = window) {
    // matchMedia est absent de jsdom.
    this.faite = fenetre.matchMedia?.('(display-mode: standalone)').matches ?? false;
    fenetre.addEventListener('beforeinstallprompt', (e) => {
      // Pas de bandeau du navigateur : le bouton de l'application le remplace.
      e.preventDefault();
      this.invitation = e as InvitationInstallation;
      this.possible = true;
      this.faite = false;
    });
    fenetre.addEventListener('appinstalled', () => {
      this.invitation = null;
      this.possible = false;
      this.faite = true;
    });
  }

  /** Ouvre la fenêtre d'installation du navigateur. Une invitation ne sert qu'une fois. */
  async installer(): Promise<void> {
    const invitation = this.invitation;
    if (!invitation) return;
    this.invitation = null;
    this.possible = false;
    await invitation.prompt();
  }
}

/** Créée au chargement de la page : l'invitation peut arriver avant l'affichage d'un écran. */
export const installation = new Installation();

/** Fonctionnement hors ligne : le service worker n'existe que dans le build. */
export function activerHorsLigne(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').catch((e: unknown) => console.warn('Hors ligne indisponible', e));
}
