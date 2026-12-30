// Réunit le build de dist/ en une seule page HTML (script, styles et polices dedans), pour la publier hors de Pages.
// Usage, après `npm run build` : node scripts/page-unique.mjs <fichier de sortie>
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const lire = (chemin) => readFileSync(join(dist, chemin));
let page = lire('index.html').toString();
let script = '';
page = page
  .replace(/\s*<link rel="icon"[^>]*>/, '')
  .replace(/\s*<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/, (_, f) => {
    script = lire(f).toString().replaceAll('</script', '<\\/script');
    return '';
  })
  .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/, (_, f) => {
    const css = lire(f)
      .toString()
      .replace(/,\s*url\([^)]*\.woff\)\s*format\(["']?woff["']?\)/g, '')
      .replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, p) => {
        return `url(data:font/woff2;base64,${lire(join(dirname(f), p)).toString('base64')})`;
      });
    return `<style>${css}</style>`;
  });
if (!script || !page.includes('<style>')) throw new Error('Build inattendu : script ou styles introuvables');
page = page.replace('</body>', () => `<script type="module">${script}</script>\n</body>`);
writeFileSync(process.argv[2], page);
