import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { config } from './vercel.mjs';

// Keep the standalone Angular build available to avvia.mjs.
const out = config.outputDirectory;
const origin = new URL(config.rewrites[0].destination).origin;
rmSync(out, { recursive: true, force: true });
cpSync('dist/hub-frontend/browser', out, { recursive: true });
const index = out + '/index.html';
const html = readFileSync(index, 'utf8');
if (!html.includes('<head>')) throw Error('Elemento head mancante');
writeFileSync(index, html.replace('<head>',
  '<head><meta name="albi-socket-origin" content="' + origin + '">'));
