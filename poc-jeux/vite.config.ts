/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // Chemins relatifs : le build fonctionne sous https://<compte>.github.io/fretmap/poc-jeux/ comme à la racine.
  base: './',
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
