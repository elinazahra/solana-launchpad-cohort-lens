import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const inputPath = join(ROOT, "data", "raw", "snapshot-2026-12-11-v2.json");
const outputPath = join(ROOT, "data", "cohorts.json");
const raw = JSON.parse(readFileSync(inputPath, "utf8").replace(/^\uFEFF/, ""));
const metadata = raw?.metadata;

if (!metadata || !raw?.cohorts || !metadata.snapshot_at_utc || !metadata.windows_hours) {
  throw new TypeError("Source snapshot metadata is incomplete");
}

const finiteNonNegative = value => typeof value === "number" && Number.isFinite(value) && value >= 0;
const address = value => typeof value === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
const asNumber = value => {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return finiteNonNegative(number) ? number : null;
};
const asInstant = value => {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  const instant = new Date(value * 1000);
  return Number.isFinite(instant.getTime()) ? instant.toISOString() : null;
};
const validIso = value => typeof value === "string" && Number.isFinite(Date.parse(value));
const toIso = value => {
  if (!Number.isInteger(value) || value <= 0) return null;
  const instant = new Date(value * 1000);
  return Number.isFinite(instant.getTime()) ? instant.toISOString() : null;
};

function normalizeDailyPool(pool, role, mint) {
  if (pool === null || pool === undefined) return null;
  if (!address(pool.pool_address) || !Array.isArray(pool.ohlcv_daily)) {
    throw new TypeError(`Invalid ${role} daily OHLCV for ${mint}`);
  }
  const candles = pool.ohlcv_daily.map((row, index) => {
    if (!Array.isArray(row) || row.length !== 6 || !row.every(Number.isFinite)) {
      throw new TypeError(`Invalid ${role} candle ${index} for ${mint}`);
    }
    const [timestamp, open, high, low, close, volume] = row;
    if (!toIso(timestamp) || [open, high, low, close, volume].some(value => value < 0)
      || high < Math.max(open, close, low) || low > Math.min(open, close, high)) {
      throw new TypeError(`Invalid ${role} OHLCV values at candle ${index} for ${mint}`);
    }
    return { timestamp: toIso(timestamp), openUsd: open, highUsd: high, lowUsd: low, closeUsd: close, volumeUsd: volume };
  });
  for (let index = 1; index < candles.length; index++) {
    if (Date.parse(candles[index - 1].timestamp) >= Date.parse(candles[index].timestamp)) {
      throw new TypeError(`${role} candle timestamps are not strictly increasing for ${mint}`);
    }
  }
  if (Number(pool.candles) !== candles.length) throw new TypeError(`${role} candle count mismatch for ${mint}`);
  if (candles.length && (toIso(pool.first_candle_ts) !== candles[0].timestamp || toIso(pool.last_candle_ts) !== candles.at(-1).timestamp)) {
    throw new TypeError(`${role} candle timestamp bounds mismatch for ${mint}`);
  }
  return { poolAddress: pool.pool_address, candles };
}

const cohortSpecs = [
  { sourceAge: "D7", sourceLaunchpad: "pump-fun", horizonDays: 7, launchpadName: "Pump.fun", captureStatus: "sample" },
  { sourceAge: "D7", sourceLaunchpad: "raydium-launchlab", horizonDays: 7, launchpadName: "Raydium LaunchLab", captureStatus: "census" },
  { sourceAge: "D30", sourceLaunchpad: "pump-fun", horizonDays: 30, launchpadName: "Pump.fun", captureStatus: "census" },
  { sourceAge: "D30", sourceLaunchpad: "raydium-launchlab", horizonDays: 30, launchpadName: "Raydium LaunchLab", captureStatus: "census" }
];

const seenMints = new Set();
const cohorts = cohortSpecs.map(spec => {
  const sourceTokens = raw.cohorts?.[spec.sourceAge]?.[spec.sourceLaunchpad];
  if (!Array.isArray(sourceTokens)) throw new TypeError(`Missing source group ${spec.sourceAge}.${spec.sourceLaunchpad}`);
  const window = metadata.windows_hours[spec.sourceAge];
  if (!Number.isFinite(window?.min) || !Number.isFinite(window?.max)) throw new TypeError(`Invalid age window ${spec.sourceAge}`);

  const tokens = sourceTokens.map(source => {
    const origin = source?.origin_pool;
    if (!address(source?.mint) || seenMints.has(source.mint)) throw new TypeError("Invalid or duplicate mint in source snapshot");
    seenMints.add(source.mint);
    if (!address(origin?.pool_address) || typeof origin?.dex !== "string" || !origin.dex || !validIso(origin?.pool_created_at)) {
      throw new TypeError(`Missing pool-origin evidence for ${source.mint}`);
    }

  const poolOhlcv = source?.ohlcv?.earliest_pool;
  const earliestPoolHistory = normalizeDailyPool(poolOhlcv, "earliest_pool", source.mint);
  const mainPoolHistory = normalizeDailyPool(source?.ohlcv?.main_pool, "main_pool", source.mint);
    const candleCount = Number(poolOhlcv?.candles);
    const volumeTotalUsd = asNumber(poolOhlcv?.volume_total_usd);
    const candleTimes = [asInstant(poolOhlcv?.first_candle_ts), asInstant(poolOhlcv?.last_candle_ts)].filter(Boolean);
    if (!Number.isInteger(candleCount) || candleCount < 0 || volumeTotalUsd === null || (candleCount > 0 && candleTimes.length !== 2)) {
      throw new TypeError(`Invalid OHLCV summary for ${source.mint}`);
    }
    const sortedCandleTimes = candleTimes.sort((a, b) => Date.parse(a) - Date.parse(b));
    const details = source?.launchpad_details ?? {};
    const destination = details.migrated_destination_pool_address;

    return {
      mint: source.mint,
      name: typeof source.name === "string" ? source.name : null,
      symbol: typeof source.symbol === "string" ? source.symbol : null,
      launchpadId: spec.sourceLaunchpad,
      originEvidence: {
        poolAddress: origin.pool_address,
        dex: origin.dex,
        poolCreatedAt: origin.pool_created_at,
        observedBasePoolCount: Number.isInteger(Number(source.pools_count_base)) && Number(source.pools_count_base) > 0 ? Number(source.pools_count_base) : null,
        quoteMint: address(origin.quote_mint) ? origin.quote_mint : null,
        quoteSymbol: typeof origin.quote_symbol === "string" ? origin.quote_symbol : null,
        originAgeHours: asNumber(source.origin_age_hours),
        outsideAgeWindow: source.origin_outside_window === true
      },
      migrationEvidence: {
        graduationComplete: typeof details.completed === "boolean" ? details.completed : null,
        completedAt: validIso(details.completed_at) ? details.completed_at : null,
        destinationPoolAddress: address(destination) ? destination : null,
        graduationPercentage: asNumber(details.graduation_percentage)
      },
      ohlcvSummary: {
        sourcePoolAddress: address(poolOhlcv?.pool_address) ? poolOhlcv.pool_address : null,
        candleCount,
        windowStartAt: sortedCandleTimes[0] ?? null,
        windowEndAt: sortedCandleTimes.at(-1) ?? null,
        volumeTotalUsd
      },
      dailyOhlcv: {
        interval: "1d",
        earliestPool: earliestPoolHistory,
        mainPool: mainPoolHistory
      },
      currentSnapshot: {
        observedAt: metadata.snapshot_at_utc,
        reserveUsd: asNumber(source.reserve_now_usd_total_base),
        holderCount: asNumber(source.holders_count),
        volume24hUsd: asNumber(source.volume_h24_usd_origin_pool)
      }
    };
  });

  const isD7PumpFunSample = spec.sourceAge === "D7" && spec.sourceLaunchpad === "pump-fun";
  return {
    cohortId: `${spec.sourceAge.toLowerCase()}:${spec.sourceLaunchpad}`,
    launchpadId: spec.sourceLaunchpad,
    launchpadName: spec.launchpadName,
    horizonDays: spec.horizonDays,
    ageLabel: `D${spec.horizonDays}-age`,
    poolAgeHoursMin: window.min,
    poolAgeHoursMax: window.max,
    captureStatus: spec.captureStatus,
    captureCount: tokens.length,
    captureNote: isD7PumpFunSample
      ? "Sample capped at 25 pages (498 captured); the eligible set exceeds 10,000 pools and API ordering may favour higher-volume pools. Not a census."
      : "Muse reports this selected cohort group as a complete census.",
    provenance: {
      selector: "Global CoinGecko Onchain pools megafilter filtered by pool creation age; network=solana; launchpad-specific base-token origin evidence.",
      originEvidence: "Earliest pool where the token mint is the base token, including DEX and pool_created_at; launchpad details are retained separately.",
      activitySource: "Daily OHLCV candles for the earliest base-token pool and, where captured, the main pool. Candle-bearing dates are observed records; missing dates are unknown and are not treated as zero activity.",
      currentSnapshotSource: "CoinGecko pool reserve, holder count, and origin-pool 24-hour volume at snapshot time."
    },
    tokens
  };
});

const actualTotal = cohorts.reduce((sum, cohort) => sum + cohort.tokens.length, 0);
if (actualTotal !== metadata.total_mints) throw new TypeError("Group counts do not match source metadata");

const manifest = {
  schemaVersion: 4,
  generatedAt: metadata.snapshot_at_utc,
  source: "CoinGecko Onchain API",
  network: metadata.network,
  snapshotStatus: "verified",
  sourceSnapshotFile: "data/raw/snapshot-2026-12-11-v2.json",
  captureMethod: metadata.method,
  snapshotMetadata: metadata,
  attribution: "Market data provided by CoinGecko",
  cohorts
};

writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
process.stdout.write(`Imported ${actualTotal} unique mints into ${outputPath}\n`);
