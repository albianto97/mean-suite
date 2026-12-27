import { createReadStream, createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pipeline } from 'node:stream/promises';
import { createBrotliDecompress } from 'node:zlib';
import { extract } from 'tar-fs';

const require = createRequire(import.meta.url);
const packageEntry = require.resolve('@sparticuz/chromium');
const bin = resolve(dirname(packageEntry), '../../bin');
const temp = tmpdir();

async function inflateFile(source, target) {
  if (existsSync(target)) return;
  await pipeline(createReadStream(source), createBrotliDecompress(), createWriteStream(target));
  await chmod(target, 0o755);
}

async function extractTar(source, target, marker) {
  if (existsSync(marker)) return;
  mkdirSync(target, { recursive: true });
  await pipeline(
    createReadStream(source),
    createBrotliDecompress(),
    extract(target, { chown: false }),
  );
}

await inflateFile(resolve(bin, 'chromium.br'), resolve(temp, 'albi-playwright-chromium'));
await extractTar(resolve(bin, 'fonts.tar.br'), resolve(temp, 'fonts'), resolve(temp, 'fonts', 'fonts.conf'));
await extractTar(resolve(bin, 'swiftshader.tar.br'), temp, resolve(temp, 'libGLESv2.so'));

console.log('[e2e-browser] Chromium headless pronto');
