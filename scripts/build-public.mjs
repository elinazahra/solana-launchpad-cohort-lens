import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { summarizeManifest } from '../src/metrics.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const source = JSON.parse(readFileSync(join(root, 'data/cohorts.json'), 'utf8').replace(/^\uFEFF/, ''));
const verified = summarizeManifest(source);
if (verified.snapshotStatus !== 'verified' || !verified.cohorts?.length) {
  throw new Error('Expected the verified source snapshot and its full cohort records.');
}

const cohorts = verified.cohorts.map(cohort => {
  const { tokens, ...summary } = cohort;
  if (cohort.dataStatus !== 'valid' || !Array.isArray(tokens) || tokens.length !== summary.totalTokens
    || !Array.isArray(cohort.rows) || cohort.rows.length !== tokens.length) {
    throw new Error('Cohort ' + cohort.cohortId + ' failed full-record validation.');
  }
  return { ...summary, rows: cohort.rows };
});
const mintCount = cohorts.reduce((sum, cohort) => sum + cohort.rows.length, 0);
if (mintCount !== verified.snapshotMetadata?.total_mints) {
  throw new Error('Full public mint rows do not match verified snapshot metadata.');
}
const manifest = {
  schemaVersion: verified.schemaVersion,
  generatedAt: verified.generatedAt,
  source: verified.source,
  network: verified.network,
  snapshotStatus: verified.snapshotStatus,
  sourceSnapshotFile: typeof verified.sourceSnapshotFile === 'string'
    ? verified.sourceSnapshotFile.split(/[\\/]/).pop()
    : null,
  attribution: verified.attribution,
  releaseProfile: 'public-full',
  snapshotMetadata: {
    snapshot_at_utc: verified.snapshotMetadata?.snapshot_at_utc ?? null,
    windows_hours: verified.snapshotMetadata?.windows_hours ?? null,
    dexes: verified.snapshotMetadata?.dexes ?? [],
    network: verified.snapshotMetadata?.network ?? verified.network,
    counts: verified.snapshotMetadata?.counts ?? {},
    total_mints: verified.snapshotMetadata?.total_mints ?? 0
  },
  cohorts
};
const data = JSON.stringify(manifest) + '\n';

mkdirSync(join(dist, 'data'), { recursive: true });
cpSync(join(root, 'public'), dist, { recursive: true });
cpSync(join(root, 'METHODOLOGY.md'), join(dist, 'METHODOLOGY.md'));
writeFileSync(join(dist, 'data/cohorts.json'), data, 'utf8');
process.stdout.write('Built dashboard for ' + manifest.cohorts.length + ' cohorts and ' + mintCount + ' mint records.\n');
