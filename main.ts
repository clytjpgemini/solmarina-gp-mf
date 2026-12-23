// Solmarina Grand Prix — deterministic Node 22 submission entrypoint.
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output) and emits
// the byte-reproducible make.fun dossier using the unmodified kit library.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

export function packageEntry(repoDir: string, outDir: string, caps: DossierCaps): void {
  mkdirSync(outDir, { recursive: true });
  const gameOut = join(outDir, 'game');
  const shotsOut = join(outDir, 'screenshots');
  if (existsSync(gameOut)) rmSync(gameOut, { recursive: true, force: true });
  if (existsSync(shotsOut)) rmSync(shotsOut, { recursive: true, force: true });

  cpSync(join(repoDir, 'game'), gameOut, { recursive: true });
  mkdirSync(shotsOut, { recursive: true });
  const srcShots = join(repoDir, 'screenshots');
  if (existsSync(srcShots)) {
    cpSync(srcShots, shotsOut, { recursive: true });
  }

  try {
    const dossierBytes = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const issues = collectDossierIssues(outDir, caps);
    console.error(issues.length > 0 ? issues.join('\n') : `Solmarina packager failed: ${err.message}`);
    process.exitCode = 1;
  }
}

function collectDossierIssues(outDir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    issues.push('dossier: game/ directory is missing');
  } else {
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath) || !lstatSync(indexPath).isFile()) {
      issues.push('dossier: game/index.html is missing');
    } else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
      issues.push(`dossier: game/index.html exceeds ${INDEX_HTML_MAX_BYTES} bytes`);
    }
    const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const cur = rel === '' ? gameDir : join(gameDir, rel);
      for (const entry of readdirSync(cur, { withFileTypes: true })) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > maxPath) issues.push(`dossier: path too long: game/${path}`);
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (!st.isFile()) issues.push(`dossier: non-regular file in game/: ${path}`);
      }
    }
  }

  const shotsDir = join(outDir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    issues.push('dossier: screenshots/ directory is missing');
  } else {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) issues.push('dossier: screenshots/ contains no images');
    if (names.length > maxShots) issues.push(`dossier: ${names.length} screenshots exceeds max ${maxShots}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const full = join(shotsDir, name);
      const size = lstatSync(full).size;
      if (size > maxBytes) issues.push(`dossier: screenshots/${name} is ${size} bytes (max ${maxBytes})`);
      const head = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isJpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!head.equals(pngMagic) && !isJpg) issues.push(`dossier: screenshots/${name} is not PNG or JPEG`);
    }
  }
  return issues;
}

packageEntry(REPO_ROOT, OUTPUT_DIR, DOSSIER_CAPS);
