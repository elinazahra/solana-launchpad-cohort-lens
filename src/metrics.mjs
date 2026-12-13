const finiteNonNegative = value => typeof value === "number" && Number.isFinite(value) && value >= 0;
const validAddress = value => typeof value === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
const validInstant = value => typeof value === "string" && Number.isFinite(Date.parse(value));

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function mean(values) {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function numericOrNull(value) {
  return finiteNonNegative(value) ? value : null;
}

function summarizeOhlcv(token) {
  const source = token?.ohlcvSummary;
  if (!source || !Number.isInteger(source.candleCount) || source.candleCount < 0 || !finiteNonNegative(source.volumeTotalUsd)) {
    return { status: "unknown", candleCount: null, volumeTotalUsd: null, windowStartAt: null, windowEndAt: null };
  }
  const start = source.windowStartAt;
  const end = source.windowEndAt;
  if (source.candleCount > 0 && (!validInstant(start) || !validInstant(end) || Date.parse(start) > Date.parse(end))) {
    return { status: "unknown", candleCount: null, volumeTotalUsd: null, windowStartAt: null, windowEndAt: null };
  }
  return {
    status: source.candleCount > 0 ? "observed" : "no_records",
    candleCount: source.candleCount,
    volumeTotalUsd: source.volumeTotalUsd,
    windowStartAt: validInstant(start) ? start : null,
    windowEndAt: validInstant(end) ? end : null
  };
}

function summarizeToken(token) {
  const sourceSnapshot = token?.currentSnapshot ?? {};
  const observedAt = validInstant(sourceSnapshot.observedAt) ? sourceSnapshot.observedAt : null;
  const origin = token?.originEvidence;
  const originValid = validAddress(origin?.poolAddress)
    && typeof origin?.dex === "string"
    && origin.dex.length > 0
    && validInstant(origin?.poolCreatedAt);
  const ohlcv = summarizeOhlcv(token);
  const observedAtMs = observedAt ? Date.parse(observedAt) : null;
  const lastCandleAtMs = validInstant(ohlcv.windowEndAt) ? Date.parse(ohlcv.windowEndAt) : null;
  const lastCandleAgeHours = observedAtMs !== null && lastCandleAtMs !== null && observedAtMs >= lastCandleAtMs
    ? (observedAtMs - lastCandleAtMs) / 3600000
    : null;
  return {
    mint: typeof token?.mint === "string" ? token.mint : "unknown",
    name: typeof token?.name === "string" ? token.name : null,
    symbol: typeof token?.symbol === "string" ? token.symbol : null,
    originEvidence: originValid ? origin : null,
    migrationEvidence: token?.migrationEvidence ?? null,
    ohlcv: { ...ohlcv, lastCandleAgeHours },
    dailyOhlcv: summarizeDailyOhlcv(token?.dailyOhlcv),
    currentSnapshot: {
      observedAt,
      reserveUsd: numericOrNull(sourceSnapshot.reserveUsd),
      holderCount: numericOrNull(sourceSnapshot.holderCount),
      volume24hUsd: numericOrNull(sourceSnapshot.volume24hUsd)
    }
  };
}

function validDailyCandle(candle) {
  return candle && validInstant(candle.timestamp)
    && [candle.openUsd, candle.highUsd, candle.lowUsd, candle.closeUsd, candle.volumeUsd].every(finiteNonNegative)
    && candle.highUsd >= Math.max(candle.openUsd, candle.closeUsd, candle.lowUsd)
    && candle.lowUsd <= Math.min(candle.openUsd, candle.closeUsd, candle.highUsd);
}

function summarizeDailyOhlcv(history) {
  if (!history || history.interval !== "1d") return { interval: "1d", earliestPool: null, mainPool: null };
  const pool = value => {
    if (!value || !validAddress(value.poolAddress) || !Array.isArray(value.candles)) return null;
    if (!value.candles.every(validDailyCandle)) return null;
    for (let index = 1; index < value.candles.length; index++) {
      if (Date.parse(value.candles[index - 1].timestamp) >= Date.parse(value.candles[index].timestamp)) return null;
    }
    return { poolAddress: value.poolAddress, candles: value.candles };
  };
  return {
    interval: "1d",
    earliestPool: pool(history.earliestPool),
    mainPool: pool(history.mainPool)
  };
}

export function validateManifest(manifest) {
  if (!manifest || manifest.schemaVersion !== 4 || !Array.isArray(manifest.cohorts)) {
    throw new TypeError("Unsupported snapshot manifest");
  }
  if (!validInstant(manifest.generatedAt)) throw new TypeError("Snapshot timestamp is invalid");
  return manifest;
}

function duplicateMints(manifest) {
  const seen = new Set();
  const duplicates = new Set();
  for (const cohort of manifest.cohorts) {
    for (const token of Array.isArray(cohort?.tokens) ? cohort.tokens : []) {
      if (!validAddress(token?.mint)) continue;
      if (seen.has(token.mint)) duplicates.add(token.mint);
      seen.add(token.mint);
    }
  }
  return duplicates;
}

export function summarizeCohort(cohort, duplicateMintSet = new Set()) {
  const errors = [];
  const horizonDays = Number(cohort?.horizonDays);
  if (![7, 30].includes(horizonDays)) errors.push("Unsupported age horizon");
  if (typeof cohort?.launchpadId !== "string" || !cohort.launchpadId) errors.push("Missing launchpad identifier");
  if (!Array.isArray(cohort?.tokens)) errors.push("Cohort tokens must be an array");
  const tokens = Array.isArray(cohort?.tokens) ? cohort.tokens : [];
  const seenInCohort = new Set();
  for (const token of tokens) {
    if (!validAddress(token?.mint)) errors.push("A token has an invalid mint address");
    else {
      if (seenInCohort.has(token.mint) || duplicateMintSet.has(token.mint)) errors.push("A mint appears more than once in the snapshot");
      seenInCohort.add(token.mint);
    }
  }

  if (errors.length) {
    return {
      dataStatus: "invalid",
      validationErrors: [...new Set(errors)],
      totalTokens: tokens.length,
      ohlcvMetrics: null,
      snapshotSummary: null,
      rows: []
    };
  }

  const rows = tokens.map(summarizeToken);
  const observed = rows.filter(row => row.ohlcv.status === "observed");
  const validOhlcv = rows.filter(row => ["observed", "no_records"].includes(row.ohlcv.status));
  const candleCounts = observed.map(row => row.ohlcv.candleCount);
  const candleVolumes = observed.map(row => row.ohlcv.volumeTotalUsd);
  const snapshots = rows.map(row => row.currentSnapshot);
  const reserves = snapshots.map(row => row.reserveUsd).filter(finiteNonNegative);
  const holders = snapshots.map(row => row.holderCount).filter(finiteNonNegative);
  const volumes24h = snapshots.map(row => row.volume24hUsd).filter(finiteNonNegative);
  const volume24hPositiveCount = volumes24h.filter(value => value > 0).length;
  const holdersAtMostOneCount = holders.filter(value => value <= 1).length;
  const lastCandleAges = rows.map(row => row.ohlcv.lastCandleAgeHours).filter(finiteNonNegative);
  const lastCandleWithin24hCount = lastCandleAges.filter(value => value < 24).length;
  const dailyCandleCounts = rows.map(row => row.dailyOhlcv.earliestPool?.candles.length ?? null).filter(Number.isInteger);
  const mainPoolRows = rows.map(row => row.dailyOhlcv.mainPool).filter(pool => pool && pool.candles.length > 0);

  return {
    dataStatus: "valid",
    validationErrors: [],
    launchpadName: cohort.launchpadName ?? cohort.launchpadId,
    ageLabel: cohort.ageLabel ?? `D${horizonDays}-age`,
    horizonDays,
    totalTokens: tokens.length,
    ohlcvMetrics: {
      summariesPresent: validOhlcv.length,
      tokensWithRecords: observed.length,
      tokensWithoutRecords: validOhlcv.length - observed.length,
      tokensUnknown: rows.length - validOhlcv.length,
      summaryCoverage: rows.length ? validOhlcv.length / rows.length : null,
      candleRecords: candleCounts.reduce((sum, value) => sum + value, 0),
      medianCandleRecordsPerToken: median(candleCounts),
      candleSampleSize: candleCounts.length,
      totalObservedVolumeUsd: candleVolumes.reduce((sum, value) => sum + value, 0),
      medianVolumeTotalUsd: median(candleVolumes),
      volumeSampleSize: candleVolumes.length
    },
    dailyOhlcvMetrics: {
      mintHistorySampleSize: dailyCandleCounts.length,
      mintsWithAnyCandle: dailyCandleCounts.filter(count => count > 0).length,
      mintHistoryCoverageRate: rows.length ? dailyCandleCounts.length / rows.length : null,
      totalCandleDays: dailyCandleCounts.reduce((sum, count) => sum + count, 0),
      medianCandleDaysPerMint: median(dailyCandleCounts),
      meanCandleDaysPerMint: mean(dailyCandleCounts),
      minCandleDaysPerMint: dailyCandleCounts.length ? Math.min(...dailyCandleCounts) : null,
      maxCandleDaysPerMint: dailyCandleCounts.length ? Math.max(...dailyCandleCounts) : null,
      mainPoolMintsWithCandles: mainPoolRows.length,
      mainPoolCandleDays: mainPoolRows.reduce((sum, pool) => sum + pool.candles.length, 0)
    },
    snapshotSummary: {
      reserveSampleSize: reserves.length,
      holderSampleSize: holders.length,
      volume24hSampleSize: volumes24h.length,
      holdersAtMostOneCount,
      holdersAtMostOneRate: holders.length ? holdersAtMostOneCount / holders.length : null,
      medianReserveUsd: median(reserves),
      medianHolderCount: median(holders),
      meanHolderCount: mean(holders),
      medianVolume24hUsd: median(volumes24h),
      meanVolume24hUsd: mean(volumes24h),
      volume24hPositiveCount,
      volume24hPositiveRate: volumes24h.length ? volume24hPositiveCount / volumes24h.length : null,
      medianLastCandleAgeHours: median(lastCandleAges),
      lastCandleRecencySampleSize: lastCandleAges.length,
      lastCandleWithin24hCount,
      lastCandleWithin24hRate: lastCandleAges.length ? lastCandleWithin24hCount / lastCandleAges.length : null
    },
    rows
  };
}

export function summarizeManifest(manifest) {
  validateManifest(manifest);
  const duplicates = duplicateMints(manifest);
  return {
    ...manifest,
    cohorts: manifest.cohorts.map(cohort => ({
      ...cohort,
      ...summarizeCohort(cohort, duplicates)
    }))
  };
}
