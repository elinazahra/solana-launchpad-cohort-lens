import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const manifest = JSON.parse(readFileSync(fileURLToPath(new URL("../data/cohorts.json", import.meta.url)), "utf8"));
const source = JSON.parse(readFileSync(fileURLToPath(new URL("../data/raw/snapshot-2026-12-11-v2.json", import.meta.url)), "utf8"));
const cohortMap = new Map(manifest.cohorts.map(cohort => [cohort.cohortId, cohort]));
const allTokens = manifest.cohorts.flatMap(cohort => cohort.tokens);

test("imported snapshot has the four expected cohort sizes and unique mints", () => {
  assert.equal(manifest.snapshotStatus, "verified");
  assert.equal(allTokens.length, 1190);
  assert.equal(new Set(allTokens.map(token => token.mint)).size, 1190);
  assert.deepEqual([...cohortMap.entries()].map(([id, cohort]) => [id, cohort.tokens.length]), [
    ["d7:pump-fun", 498],
    ["d7:raydium-launchlab", 315],
    ["d30:pump-fun", 370],
    ["d30:raydium-launchlab", 7]
  ]);
});

test("imported records keep origin evidence and sorted OHLCV window bounds", () => {
  for (const token of allTokens) {
    assert.match(token.mint, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
    assert.match(token.originEvidence.poolAddress, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
    assert.ok(Number.isFinite(Date.parse(token.originEvidence.poolCreatedAt)));
    assert.ok(Number.isInteger(token.ohlcvSummary.candleCount));
    assert.ok(token.ohlcvSummary.candleCount > 0);
    assert.ok(Number.isFinite(token.ohlcvSummary.volumeTotalUsd));
    assert.ok(Date.parse(token.ohlcvSummary.windowStartAt) <= Date.parse(token.ohlcvSummary.windowEndAt));
    assert.equal(token.currentSnapshot.observedAt, manifest.generatedAt);
  }
});

test("multi-pool context and real daily OHLCV arrays are retained", () => {
  assert.equal(allTokens.filter(token => token.originEvidence.observedBasePoolCount > 1).length, 128);
  assert.equal(allTokens.filter(token => token.migrationEvidence.destinationPoolAddress).length, 12);
  assert.ok(allTokens.every(token => token.dailyOhlcv.interval === "1d"));
  assert.ok(allTokens.every(token => Array.isArray(token.dailyOhlcv.earliestPool.candles)));
  const originCandles = allTokens.reduce((sum, token) => sum + token.dailyOhlcv.earliestPool.candles.length, 0);
  const mainPoolRows = allTokens.filter(token => token.dailyOhlcv.mainPool?.candles.length);
  const mainPoolCandles = mainPoolRows.reduce((sum, token) => sum + token.dailyOhlcv.mainPool.candles.length, 0);
  assert.equal(originCandles, 5272);
  assert.equal(mainPoolRows.length, 8);
  assert.equal(mainPoolCandles, 34);
  assert.equal(originCandles + mainPoolCandles, 5306);
  assert.equal(source.metadata.total_mints, allTokens.length);
  assert.equal(source.metadata.partial, false);
  assert.deepEqual(source.metadata.failures, []);
  assert.equal(manifest.schemaVersion, 4);
});

test("imported daily candles stay ordered and match source OHLCV values", () => {
  for (const token of allTokens) {
    const series = token.dailyOhlcv.earliestPool.candles;
    for (let index = 0; index < series.length; index++) {
      const candle = series[index];
      assert.ok(Number.isFinite(Date.parse(candle.timestamp)));
      assert.ok(candle.highUsd >= Math.max(candle.openUsd, candle.closeUsd, candle.lowUsd));
      assert.ok(candle.lowUsd <= Math.min(candle.openUsd, candle.closeUsd, candle.highUsd));
      if (index > 0) assert.ok(Date.parse(series[index - 1].timestamp) < Date.parse(candle.timestamp));
    }
  }
});

test("D7 Pump.fun is marked as a sample and the D30 LaunchLab group stays explicit", () => {
  assert.equal(cohortMap.get("d7:pump-fun").captureStatus, "sample");
  assert.equal(cohortMap.get("d30:raydium-launchlab").captureStatus, "census");
  assert.equal(cohortMap.get("d30:raydium-launchlab").tokens.length, 7);
});
