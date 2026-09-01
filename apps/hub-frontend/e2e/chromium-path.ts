import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';

export function chromiumExecutablePath(): string {
  const output = resolve(tmpdir(), 'albi-playwright-chromium');
  if (!existsSync(output)) {
    const packageEntry = require.resolve('@sparticuz/chromium');
    const compressed = resolve(dirname(packageEntry), '../../bin/chromium.br');
    writeFileSync(output, brotliDecompressSync(readFileSync(compressed)));
    chmodSync(output, 0o755);
  }
  return output;
}
