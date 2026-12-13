import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = join(ROOT, "dist");

test("static demo build includes the verified cohort summary and nested-path assets", () => {
  execFileSync(process.execPath, [join(ROOT, "scripts", "build-public.mjs")], { cwd: ROOT });
  const source = JSON.parse(readFileSync(join(ROOT, "data", "cohorts.json"), "utf8"));
  const built = JSON.parse(readFileSync(join(DIST, "data", "cohorts.json"), "utf8"));
  assert.equal(built.releaseProfile, "public-aggregates");
  assert.deepEqual(built, source);
  assert.deepEqual(built.cohorts.map(cohort => cohort.totalTokens), [498, 315, 370, 7]);
  assert.equal(built.snapshotMetadata.total_mints, 1190);
  for (const cohort of built.cohorts) {
    assert.ok(cohort.ohlcvMetrics);
    assert.ok(cohort.dailyOhlcvMetrics);
    assert.ok(cohort.snapshotSummary);
    assert.equal(Object.hasOwn(cohort, "tokens"), false);
    assert.equal(Object.hasOwn(cohort, "rows"), false);
  }
  const publicJson = JSON.stringify(built);
  assert.doesNotMatch(publicJson, /"mint"\s*:/i);
  assert.doesNotMatch(publicJson, /"poolAddress"\s*:/i);
  assert.doesNotMatch(publicJson, /"dailyOhlcv"\s*:/i);
  for (const file of ["index.html", "app.js", "styles.css", "METHODOLOGY.md"]) {
    assert.ok(existsSync(join(DIST, file)), `${file} is included in static output`);
  }
  const html = readFileSync(join(DIST, "index.html"), "utf8");
  const app = readFileSync(join(DIST, "app.js"), "utf8");
  assert.ok(html.includes('href="./styles.css"'));
  assert.ok(html.includes('src="./app.js"'));
  assert.ok(html.includes('href="./METHODOLOGY.md"'));
  assert.ok(app.includes('fetch("./data/cohorts.json")'));
  assert.ok(app.includes("individual mint rows and candle series are not included"));
});
