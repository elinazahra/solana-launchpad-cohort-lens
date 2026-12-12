# Snapshot schema

`cohorts.json` is a normalized, local copy of a verified source snapshot. The raw Muse-delivered v2 file is retained at `data/raw/snapshot-2026-12-11-v2.json`; v1 stays alongside it for comparison. Never add credentials or synthetic market data.

## Manifest

- `schemaVersion`: `4`.
- `generatedAt`: the UTC time recorded in the source snapshot.
- `source`, `network`, and `captureMethod`: source attribution and collection metadata.
- `snapshotStatus`: `verified` for this imported file.
- `snapshotMetadata`: source counts, age windows, completeness flag, and collection notes.
- `cohorts`: four launchpad/age groups.

## Cohort

Each cohort contains `launchpadId`, `horizonDays` (`7` or `30`), `poolAgeHoursMin`, `poolAgeHoursMax`, `captureStatus`, `captureCount`, a `captureNote`, `provenance`, and `tokens`.

The D7 Pump.fun group is a bounded sample of 498 mints from a set reported to exceed 10,000 pools. It was capped at 25 pages and API ordering may favour higher-volume pools. The other three groups are reported by the collector as complete censuses: D7 Raydium LaunchLab (315), D30 Pump.fun (370), and D30 Raydium LaunchLab (7). These groups should not be treated as matched, causal samples.

## Token record

- `mint`, `name`, and `symbol`: mint is the identity; name and symbol are display labels.
- `originEvidence`: earliest observed pool where the mint is the base token, with DEX, creation time, quote token, and number of observed base-token pools. `outsideAgeWindow` remains visible when source metadata says the origin falls outside the selected range.
- `migrationEvidence`: graduation state/time and destination pool address when present. Missing destination or time stays unknown.
- `ohlcvSummary`: earliest-pool candle-record count, the min/max timestamp range, and total USD volume.
- `dailyOhlcv`: interval (`1d`), ordered OHLCV candle rows for the earliest pool, and a separate main-pool series when present. Each candle keeps an ISO timestamp and open/high/low/close/volume in USD terms. The v2 capture contains 5,272 earliest-pool candles plus 34 main-pool candles across eight mints.
- `currentSnapshot`: snapshot time, summed base-token pool reserve, holder count, and origin-pool 24-hour volume.

The v2 source corrected first/last candle bounds for 867 rows. The importer validates strictly increasing candle timestamps and checks that each series' first and last timestamp agrees with its source bounds.

The API derives the age of the latest origin-pool candle from the snapshot's `observedAt` and `windowEndAt`, then reports the median age and share under 24 hours among valid timestamp pairs. This is data freshness, not active days or retention. For 24-hour volume it reports median, mean, and share above zero; for holders it reports median, mean, and share at or below one. Every denominator uses only known values and is shown in the dashboard. A zero median may coexist with nonzero values.

The dashboard reports how many mints have a returned candle series and the number of candle-bearing dates in each mint's earliest pool. A missing calendar date remains unknown; the app does not infer zero-volume or inactive days, active-day rates, or retention. `no_records` means the source reported no candle rows; it does not prove the token was inactive. Missing or malformed values remain `unknown`. The D30 LaunchLab group has only seven mints; show its sample size with every comparison.

## Re-import and validation

Run `npm.cmd run import:snapshot` from the project root. The importer reads v2, validates group counts, address format, timestamps, candle shape/order/OHLC bounds, OHLCV summary fields, and global mint uniqueness, then deterministically rewrites `data/cohorts.json`. The server validates each cohort independently so an invalid group is identified without suppressing valid groups.
