import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const config = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));

// Keep the standalone Angular build available to avvia.mjs.
const out = config.outputDirectory;
const origin = new URL(config.rewrites.find(rule => rule.source === '/api/:path*').destination).origin;
if (!origin.startsWith('https://')) throw Error('Serve un backend HTTPS');
rmSync(out, { recursive: true, force: true });
cpSync('dist/hub-frontend/browser', out, { recursive: true });
for (const index of [out + '/index.html', out + '/assets/ncc/index.html']) {
  const html = readFileSync(index, 'utf8');
  if (!html.includes('<head>')) throw Error('Elemento head mancante');
  writeFileSync(index, html.replace('<head>',
    '<head><meta name="albi-socket-origin" content="' + origin + '">'));
}
