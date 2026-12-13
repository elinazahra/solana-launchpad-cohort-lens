import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const data = readFileSync(join(root, 'data/cohorts.json'), 'utf8');
const manifest = JSON.parse(data);
const privateFields = new Set(['tokens', 'rows', 'mint', 'poolAddress', 'dailyOhlcv']);

function includesPrivateFields(value) {
  return value !== null && typeof value === 'object' &&
    Object.entries(value).some(([key, nested]) => privateFields.has(key) || includesPrivateFields(nested));
}

if (manifest.releaseProfile !== 'public-aggregates' || !manifest.cohorts?.length || includesPrivateFields(manifest)) {
  throw new Error('Expected a public cohort aggregate file without per-mint entries.');
}

mkdirSync(join(dist, 'data'), { recursive: true });
cpSync(join(root, 'public'), dist, { recursive: true });
cpSync(join(root, 'METHODOLOGY.md'), join(dist, 'METHODOLOGY.md'));
writeFileSync(join(dist, 'data/cohorts.json'), data, 'utf8');
process.stdout.write('Built dashboard for ' + manifest.cohorts.length + ' cohorts.\n');
