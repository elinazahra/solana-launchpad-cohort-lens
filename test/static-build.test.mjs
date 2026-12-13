import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = join(ROOT, "dist");

test("static demo build preserves verified per-mint records and candle series", () => {
  execFileSync(process.execPath, [join(ROOT, "scripts", "build-public.mjs")], { cwd: ROOT });
  const source = JSON.parse(readFileSync(join(ROOT, "data", "cohorts.json"), "utf8"));
  const built = JSON.parse(readFileSync(join(DIST, "data", "cohorts.json"), "utf8"));
  assert.equal(built.releaseProfile, "public-full");
  assert.deepEqual(built.cohorts.map(cohort => cohort.totalTokens), [498, 315, 370, 7]);
  assert.equal(built.snapshotMetadata.total_mints, 1190);
  assert.deepEqual(built.cohorts.map(cohort => cohort.rows.length), [498, 315, 370, 7]);
  assert.equal(Object.hasOwn(built.cohorts[0], "tokens"), false, "build avoids shipping duplicate source rows");
  assert.equal(built.cohorts.reduce((sum, cohort) => sum + cohort.dailyOhlcvMetrics.totalCandleDays, 0), 5272);
  assert.equal(built.cohorts.reduce((sum, cohort) => sum + cohort.dailyOhlcvMetrics.mainPoolCandleDays, 0), 34);
  const candleCounts = built.cohorts.reduce((counts, cohort) => {
    for (const row of cohort.rows) {
      counts.origin += row.dailyOhlcv.earliestPool?.candles.length ?? 0;
      counts.main += row.dailyOhlcv.mainPool?.candles.length ?? 0;
    }
    return counts;
  }, { origin: 0, main: 0 });
  assert.deepEqual(candleCounts, { origin: 5272, main: 34 });
  for (const cohort of built.cohorts) {
    assert.ok(cohort.ohlcvMetrics);
    assert.ok(cohort.dailyOhlcvMetrics);
    assert.ok(cohort.snapshotSummary);
    assert.equal(cohort.rows.length, cohort.totalTokens);
    assert.ok(cohort.rows.every(row => typeof row.mint === "string" && Array.isArray(row.dailyOhlcv.earliestPool?.candles)));
  }
  assert.deepEqual(built.cohorts.map(cohort => cohort.rows.map(row => row.mint)), source.cohorts.map(cohort => cohort.tokens.map(token => token.mint)));
  assert.deepEqual(built.cohorts.map(cohort => cohort.rows.map(row => row.dailyOhlcv)), source.cohorts.map(cohort => cohort.tokens.map(token => token.dailyOhlcv)));
  for (const file of ["index.html", "app.js", "styles.css", "METHODOLOGY.md"]) {
    assert.ok(existsSync(join(DIST, file)), `${file} is included in static output`);
  }
  const html = readFileSync(join(DIST, "index.html"), "utf8");
  const app = readFileSync(join(DIST, "app.js"), "utf8");
  assert.ok(html.includes('href="./styles.css"'));
  assert.ok(html.includes('src="./app.js"'));
  assert.ok(html.includes('href="./METHODOLOGY.md"'));
  assert.ok(app.includes('fetch("./data/cohorts.json")'));
  assert.ok(app.includes("cohorts.map(renderEvidence)"));
});
