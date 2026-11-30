// Multi-page build of the review scenes for hosting: asset review, street test and the whole city.
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
// the commit this was built from, for the bus's hello and the debug panel
const BUILD = (process.env.VERCEL_GIT_COMMIT_SHA || (() => { try { return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'dev'; } })()).slice(0, 10);
export default {
  base: './',
  define: { __BUILD__: JSON.stringify(BUILD) },
  build: { target: 'es2022', outDir: '../dist', emptyOutDir: true, rollupOptions: { input: { index: resolve(__dirname, 'index.html'), street: resolve(__dirname, 'street.html'), city: resolve(__dirname, 'city.html'), stage: resolve(__dirname, 'stage.html'), laser: resolve(__dirname, 'laser.html'), andie: resolve(__dirname, 'andie.html'), hero: resolve(__dirname, 'hero.html'), world: resolve(__dirname, 'world.html'), live: resolve(__dirname, 'live.html'), liquid: resolve(__dirname, 'liquid.html'), blossom: resolve(__dirname, 'blossom.html'), statues: resolve(__dirname, 'statues.html') } } },
  worker: { format: 'es' },
};
