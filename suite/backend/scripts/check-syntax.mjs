import { readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const roots = ['src', 'scripts', 'test'];

async function collectJsFiles(relativeDir) {
  const absoluteDir = path.join(backendRoot, relativeDir);
  const entries = await readdir(absoluteDir, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const relativePath = path.join(relativeDir, entry.name);
    if (entry.isDirectory()) return collectJsFiles(relativePath);
    return entry.isFile() && /\.(?:js|mjs)$/.test(entry.name) ? [relativePath] : [];
  }));
  return nested.flat();
}

function check(relativePath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--check', relativePath], {
      cwd: backendRoot,
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('exit', (code) => code === 0
      ? resolve()
      : reject(new Error(`Controllo sintattico fallito: ${relativePath}`)));
  });
}

const files = (await Promise.all(roots.map(collectJsFiles))).flat().sort();
for (const file of files) await check(file);
console.log(`[check:syntax] ${files.length} file verificati`);
