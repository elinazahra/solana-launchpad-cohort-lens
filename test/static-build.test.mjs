import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { summarizeManifest } from "../src/metrics.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = join(ROOT, "dist");

test("static demo preserves summaries, mint evidence, OHLCV and nested-path assets", () => {
  execFileSync(process.execPath, [join(ROOT, "scripts", "build-static.mjs")], { cwd: ROOT });
  const source = JSON.parse(readFileSync(join(ROOT, "data", "cohorts.json"), "utf8"));
  const built = JSON.parse(readFileSync(join(DIST, "data", "cohorts.json"), "utf8"));
  const verified = summarizeManifest(source);
  assert.equal(built.releaseProfile, "public-full");
  assert.deepEqual(built.cohorts.map(cohort => cohort.totalTokens), [498, 315, 370, 7]);
  assert.equal(built.snapshotMetadata.total_mints, 1190);
  for (let index = 0; index < built.cohorts.length; index += 1) {
    const cohort = built.cohorts[index];
    const sourceSummary = verified.cohorts[index];
    assert.deepEqual(cohort.ohlcvMetrics, sourceSummary.ohlcvMetrics);
    assert.deepEqual(cohort.dailyOhlcvMetrics, sourceSummary.dailyOhlcvMetrics);
    assert.deepEqual(cohort.snapshotSummary, sourceSummary.snapshotSummary);
    assert.equal(Object.hasOwn(cohort, "tokens"), false);
    assert.equal(cohort.rows.length, cohort.totalTokens);
    assert.deepEqual(cohort.rows, sourceSummary.rows);
    const tokens = source.cohorts[index].tokens;
    assert.deepEqual(cohort.rows.map(row => row.mint), tokens.map(token => token.mint));
    assert.deepEqual(cohort.rows.map(row => row.dailyOhlcv), tokens.map(token => token.dailyOhlcv));
  }
  const rows = built.cohorts.flatMap(cohort => cohort.rows);
  assert.equal(new Set(rows.map(row => row.mint)).size, 1190);
  for (const [pool, count] of [["earliestPool", 5272], ["mainPool", 34]]) {
    assert.equal(rows.reduce((n, row) => n + (row.dailyOhlcv[pool]?.candles.length ?? 0), 0), count);
  }
  for (const file of ["index.html", "app.js", "styles.css", "METHODOLOGY.md"]) {
    assert.ok(existsSync(join(DIST, file)), `${file} is included in static output`);
  }
  const html = readFileSync(join(DIST, "index.html"), "utf8");
  const app = readFileSync(join(DIST, "app.js"), "utf8");
  assert.ok(html.includes('href="./styles.css"'));
  assert.ok(html.includes('src="./app.js"'));
  assert.ok(html.includes('href="./METHODOLOGY.md"'));
  assert.ok(app.includes('fetch("./data/cohorts.json")'));
});
