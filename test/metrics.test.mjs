import test from "node:test";
import assert from "node:assert/strict";
import { summarizeCohort, summarizeManifest, validateManifest } from "../src/metrics.mjs";

const mintA = "So11111111111111111111111111111111111111112";
const mintB = "SysvarRent111111111111111111111111111111111";
const poolA = "11111111111111111111111111111111";
const poolB = "22222222222222222222222222222222";

function token(mint, {
  candleCount = 5,
  volumeTotalUsd = 125,
  reserveUsd = 12000,
  holderCount = 4,
  volume24hUsd = 100,
  poolAddress = poolA
} = {}) {
  return {
    mint,
    name: "Example",
    symbol: "EX",
    originEvidence: { poolAddress, dex: "pump-fun", poolCreatedAt: "2026-12-01T00:00:00.000Z" },
    migrationEvidence: { graduationComplete: false, completedAt: null, destinationPoolAddress: null, graduationPercentage: 25 },
    ohlcvSummary: {
      sourcePoolAddress: poolAddress,
      candleCount,
      windowStartAt: candleCount ? "2026-12-01T00:00:00.000Z" : null,
      windowEndAt: candleCount ? "2026-12-06T00:00:00.000Z" : null,
      volumeTotalUsd
    },
    currentSnapshot: { observedAt: "2026-12-07T00:00:00.000Z", reserveUsd, holderCount, volume24hUsd }
  };
}

function cohort(tokens, overrides = {}) {
  return {
    cohortId: "d7:pump-fun",
    launchpadId: "pump-fun",
    launchpadName: "Pump.fun",
    horizonDays: 7,
    ageLabel: "D7-age",
    poolAgeHoursMin: 150,
    poolAgeHoursMax: 190,
    captureStatus: "census",
    captureNote: "test fixture",
    tokens,
    ...overrides
  };
}

function manifest(cohorts) {
  return { schemaVersion: 4, generatedAt: "2026-12-07T00:00:00.000Z", snapshotStatus: "verified", cohorts };
}

test("summarizes returned candle records and OHLCV volume without inferring active days", () => {
  const summary = summarizeCohort(cohort([token(mintA, { candleCount: 6, volumeTotalUsd: 150 })]));
  assert.equal(summary.ohlcvMetrics.tokensWithRecords, 1);
  assert.equal(summary.ohlcvMetrics.summariesPresent, 1);
  assert.equal(summary.ohlcvMetrics.candleRecords, 6);
  assert.equal(summary.ohlcvMetrics.medianCandleRecordsPerToken, 6);
  assert.equal(summary.ohlcvMetrics.totalObservedVolumeUsd, 150);
  assert.equal(summary.ohlcvMetrics.medianVolumeTotalUsd, 150);
  assert.equal(summary.rows[0].ohlcv.status, "observed");
  assert.equal("activeDays" in summary.rows[0].ohlcv, false);
});

test("zero candle records remain distinct from missing OHLCV data", () => {
  const noRecords = token(mintA, { candleCount: 0, volumeTotalUsd: 0 });
  noRecords.ohlcvSummary.windowStartAt = null;
  noRecords.ohlcvSummary.windowEndAt = null;
  const unknown = token(mintB);
  delete unknown.ohlcvSummary;
  const summary = summarizeCohort(cohort([noRecords, unknown]));
  assert.equal(summary.rows[0].ohlcv.status, "no_records");
  assert.equal(summary.rows[0].ohlcv.candleCount, 0);
  assert.equal(summary.rows[1].ohlcv.status, "unknown");
  assert.equal(summary.ohlcvMetrics.tokensWithoutRecords, 1);
  assert.equal(summary.ohlcvMetrics.tokensUnknown, 1);
});

test("snapshot medians stay independent and report per-field sample sizes", () => {
  const a = token(mintA, { reserveUsd: 12000, holderCount: 4, volume24hUsd: 100 });
  const b = token(mintB, { reserveUsd: 38000, holderCount: 6, volume24hUsd: 300, poolAddress: poolB });
  b.currentSnapshot.holderCount = null;
  const summary = summarizeCohort(cohort([a, b]));
  assert.equal(summary.snapshotSummary.medianReserveUsd, 25000);
  assert.equal(summary.snapshotSummary.reserveSampleSize, 2);
  assert.equal(summary.snapshotSummary.medianHolderCount, 4);
  assert.equal(summary.snapshotSummary.holderSampleSize, 1);
  assert.equal(summary.snapshotSummary.medianVolume24hUsd, 200);
});

test("reports volume and holder distributions plus latest-candle recency with field-specific denominators", () => {
  const zero = token(mintA, { volume24hUsd: 0, holderCount: 1 });
  zero.ohlcvSummary.windowEndAt = "2026-12-06T12:00:00.000Z";
  const positive = token(mintB, { volume24hUsd: 300, holderCount: 3, poolAddress: poolB });
  positive.ohlcvSummary.windowEndAt = "2026-12-05T00:00:00.000Z";
  const unknown = token("11111111111111111111111111111112");
  unknown.currentSnapshot.volume24hUsd = null;
  unknown.currentSnapshot.holderCount = null;
  unknown.currentSnapshot.observedAt = null;

  const summary = summarizeCohort(cohort([zero, positive, unknown]));
  assert.equal(summary.snapshotSummary.medianVolume24hUsd, 150);
  assert.equal(summary.snapshotSummary.meanVolume24hUsd, 150);
  assert.equal(summary.snapshotSummary.volume24hPositiveCount, 1);
  assert.equal(summary.snapshotSummary.volume24hPositiveRate, 0.5);
  assert.equal(summary.snapshotSummary.volume24hSampleSize, 2);
  assert.equal(summary.snapshotSummary.medianHolderCount, 2);
  assert.equal(summary.snapshotSummary.meanHolderCount, 2);
  assert.equal(summary.snapshotSummary.holdersAtMostOneCount, 1);
  assert.equal(summary.snapshotSummary.holdersAtMostOneRate, 0.5);
  assert.equal(summary.snapshotSummary.medianLastCandleAgeHours, 30);
  assert.equal(summary.snapshotSummary.lastCandleWithin24hCount, 1);
  assert.equal(summary.snapshotSummary.lastCandleWithin24hRate, 0.5);
  assert.equal(summary.snapshotSummary.lastCandleRecencySampleSize, 2);
  assert.equal(summary.rows[2].ohlcv.lastCandleAgeHours, null);
});

test("a candle later than its snapshot is excluded from recency rather than treated as fresh", () => {
  const future = token(mintA);
  future.ohlcvSummary.windowEndAt = "2026-12-08T00:00:00.000Z";
  const summary = summarizeCohort(cohort([future]));
  assert.equal(summary.rows[0].ohlcv.lastCandleAgeHours, null);
  assert.equal(summary.snapshotSummary.lastCandleRecencySampleSize, 0);
  assert.equal(summary.snapshotSummary.lastCandleWithin24hRate, null);
});

test("daily OHLCV metrics report returned candle days without inferring missing-day inactivity", () => {
  const first = token(mintA);
  first.dailyOhlcv = {
    interval: "1d",
    earliestPool: { poolAddress: poolA, candles: [
      { timestamp: "2026-12-01T00:00:00.000Z", openUsd: 1, highUsd: 3, lowUsd: 0.5, closeUsd: 2, volumeUsd: 100 },
      { timestamp: "2026-12-03T00:00:00.000Z", openUsd: 2, highUsd: 2.5, lowUsd: 1, closeUsd: 1.5, volumeUsd: 50 }
    ] },
    mainPool: { poolAddress: poolB, candles: [
      { timestamp: "2026-12-04T00:00:00.000Z", openUsd: 1, highUsd: 2, lowUsd: 0.8, closeUsd: 1.2, volumeUsd: 25 }
    ] }
  };
  const second = token(mintB, { poolAddress: poolB });
  second.dailyOhlcv = { interval: "1d", earliestPool: { poolAddress: poolB, candles: [] }, mainPool: null };
  const summary = summarizeCohort(cohort([first, second]));
  assert.equal(summary.dailyOhlcvMetrics.mintHistorySampleSize, 2);
  assert.equal(summary.dailyOhlcvMetrics.mintsWithAnyCandle, 1);
  assert.equal(summary.dailyOhlcvMetrics.mintHistoryCoverageRate, 1);
  assert.equal(summary.dailyOhlcvMetrics.totalCandleDays, 2);
  assert.equal(summary.dailyOhlcvMetrics.medianCandleDaysPerMint, 1);
  assert.equal(summary.dailyOhlcvMetrics.mainPoolMintsWithCandles, 1);
  assert.equal(summary.dailyOhlcvMetrics.mainPoolCandleDays, 1);
  assert.equal(summary.rows[0].dailyOhlcv.earliestPool.candles.length, 2);
  assert.equal("activeDayRate" in summary.dailyOhlcvMetrics, false);
});

test("manifest rejects unsupported top-level schema but isolates one invalid cohort", () => {
  assert.throws(() => validateManifest({ schemaVersion: 2, generatedAt: "2026-12-07T00:00:00Z", cohorts: [] }), /Unsupported/);
  const valid = cohort([token(mintA)]);
  const invalid = cohort([token(mintB)], { horizonDays: 14, cohortId: "invalid" });
  const summary = summarizeManifest(manifest([invalid, valid]));
  assert.equal(summary.cohorts[0].dataStatus, "invalid");
  assert.equal(summary.cohorts[0].validationErrors[0], "Unsupported age horizon");
  assert.equal(summary.cohorts[1].dataStatus, "valid");
});

test("duplicate mint across cohorts invalidates only affected cohorts", () => {
  const duplicatedA = cohort([token(mintA)]);
  const duplicatedB = cohort([token(mintA)], { horizonDays: 30, cohortId: "d30:pump-fun" });
  const independent = cohort([token(mintB)], { cohortId: "d7:launchlab", launchpadId: "raydium-launchlab" });
  const summary = summarizeManifest(manifest([duplicatedA, duplicatedB, independent]));
  assert.equal(summary.cohorts[0].dataStatus, "invalid");
  assert.equal(summary.cohorts[1].dataStatus, "invalid");
  assert.equal(summary.cohorts[2].dataStatus, "valid");
});

test("origin evidence missing from an individual token remains unknown", () => {
  const item = token(mintA);
  item.originEvidence.poolCreatedAt = "not-a-time";
  const summary = summarizeCohort(cohort([item]));
  assert.equal(summary.dataStatus, "valid");
  assert.equal(summary.rows[0].originEvidence, null);
});

test("invalid manifest timestamp is rejected before cohort summaries", () => {
  assert.throws(() => summarizeManifest({ ...manifest([]), generatedAt: "not-a-time" }), /timestamp/);
});
