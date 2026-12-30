import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';

/** Écrit `sw.js` dans le build, avec la liste des fichiers à garder hors ligne et une version tirée de leur contenu. */
export function horsLigne(): Plugin {
  let dossier = '';
  return {
    name: 'fretmap-hors-ligne',
    apply: 'build',
    configResolved(config) {
      dossier = join(config.root, config.build.outDir);
    },
    closeBundle() {
      const modele = readFileSync(join(import.meta.dirname, 'sw.js'), 'utf8');
      const fichiers = readdirSync(dossier, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) =>
          join(f.parentPath, f.name)
            .slice(dossier.length + 1)
            .replaceAll(sep, '/'),
        )
        .filter((f) => f !== 'sw.js')
        .sort();
      const empreinte = createHash('sha256').update(modele);
      for (const f of fichiers) empreinte.update(f).update(readFileSync(join(dossier, f)));
      const sw = modele
        .replace("'__VERSION__'", () => JSON.stringify(empreinte.digest('hex').slice(0, 12)))
        // La page est gardée sous l'adresse du site, pas sous index.html.
        .replace("['__FICHIERS__']", () => JSON.stringify(fichiers.filter((f) => f !== 'index.html')));
      writeFileSync(join(dossier, 'sw.js'), sw);
    },
  };
}
