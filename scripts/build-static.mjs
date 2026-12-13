import { copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { summarizeManifest } from "../src/metrics.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = join(ROOT, "dist");
const manifest = JSON.parse(readFileSync(join(ROOT, "data", "cohorts.json"), "utf8").replace(/^\uFEFF/, ""));
const verified = summarizeManifest(manifest);
if (verified.snapshotStatus !== "verified" || !verified.cohorts.length) {
  throw new Error("A verified snapshot with cohort records is required.");
}
let mintCount = 0;
for (const cohort of verified.cohorts) {
  if (cohort.dataStatus !== "valid" || !Array.isArray(cohort.rows) ||
      cohort.rows.length !== cohort.tokens.length || cohort.rows.length !== cohort.totalTokens) {
    throw new Error(`Cohort ${cohort.cohortId} has incomplete mint records.`);
  }
  mintCount += cohort.rows.length;
}
if (mintCount !== verified.snapshotMetadata?.total_mints) {
  throw new Error("Mint rows do not match the verified snapshot total.");
}
const summary = {
  schemaVersion: verified.schemaVersion,
  generatedAt: verified.generatedAt,
  source: verified.source,
  network: verified.network,
  snapshotStatus: verified.snapshotStatus,
  sourceSnapshotFile: typeof verified.sourceSnapshotFile === "string"
    ? verified.sourceSnapshotFile.split(/[\\/]/).pop()
    : null,
  attribution: verified.attribution,
  releaseProfile: "public-full",
  snapshotMetadata: {
    snapshot_at_utc: verified.snapshotMetadata?.snapshot_at_utc ?? null,
    windows_hours: verified.snapshotMetadata?.windows_hours ?? null,
    dexes: verified.snapshotMetadata?.dexes ?? [],
    network: verified.snapshotMetadata?.network ?? verified.network,
    counts: verified.snapshotMetadata?.counts ?? {},
    total_mints: verified.snapshotMetadata?.total_mints ?? 0
  },
  cohorts: verified.cohorts.map(cohort => ({
    cohortId: cohort.cohortId,
    launchpadId: cohort.launchpadId,
    launchpadName: cohort.launchpadName,
    horizonDays: cohort.horizonDays,
    ageLabel: cohort.ageLabel,
    poolAgeHoursMin: cohort.poolAgeHoursMin,
    poolAgeHoursMax: cohort.poolAgeHoursMax,
    captureStatus: cohort.captureStatus,
    captureCount: cohort.captureCount,
    captureNote: cohort.captureNote,
    provenance: cohort.provenance,
    dataStatus: cohort.dataStatus,
    validationErrors: cohort.validationErrors,
    totalTokens: cohort.totalTokens,
    ohlcvMetrics: cohort.ohlcvMetrics,
    dailyOhlcvMetrics: cohort.dailyOhlcvMetrics,
    snapshotSummary: cohort.snapshotSummary,
    rows: cohort.rows
  }))
};

mkdirSync(DIST, { recursive: true });
cpSync(join(ROOT, "public"), DIST, { recursive: true });
copyFileSync(join(ROOT, "METHODOLOGY.md"), join(DIST, "METHODOLOGY.md"));
mkdirSync(join(DIST, "data"), { recursive: true });
writeFileSync(join(DIST, "data", "cohorts.json"), `${JSON.stringify(summary)}\n`, "utf8");

process.stdout.write(`Built static dashboard for ${summary.cohorts.length} cohorts and ${mintCount} mints.\n`);
