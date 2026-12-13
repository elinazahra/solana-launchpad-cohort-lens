# Methodology

This project describes launch-age cohorts using CoinGecko Onchain data. It does not claim historical D7/D30 reserve survival and does not rank token safety or recommend trades.

The GitHub Pages static artifact is built from the verified snapshot with a whitelisted field set. It presents cohort summaries together with the per-mint origin, migration, current-snapshot, and daily OHLCV candle records that drive the evidence table and charts; the local Node app reads the same full offline snapshot. The selection, missing-data, and census limits below apply equally to both.

## Research question

What OHLCV candle-record counts, latest-record recency, and reported volume are present for Pump.fun and Raydium LaunchLab mints in selected launch-age windows, and what do reserve, holder, and 24-hour-volume fields show at the time of the snapshot?

## Cohort selection

The collector used the global CoinGecko Onchain pool megafilter with Solana pool-creation age ranges:

- **D7-age:** 150–190 hours before the snapshot.
- **D30-age:** 700–740 hours before the snapshot.

These are age windows based on pool creation, not exact times at which historical reserves were measured. The snapshot time is 2026-12-11 17:14:09 UTC. A mint is identified by its Solana mint address, not its name or ticker.

The delivered groups contain 498 D7 Pump.fun, 315 D7 Raydium LaunchLab, 370 D30 Pump.fun, and 7 D30 Raydium LaunchLab mints. The D7 Pump.fun group is a capped sample from more than 10,000 eligible pools, limited to the first 25 pages; API ordering may favour higher-volume pools. The collector reports the other three groups as complete censuses. The D30 LaunchLab group is very small. Do not present these groups as matched samples or use them for causal claims.

## Origin and migration evidence

Origin is taken from the earliest observed pool where the token mint is the base token. Each record preserves the pool address, DEX, creation time, and quote token. Launchpad graduation/completion fields and destination pool address are kept separately. Category tags were not used as the sole launchpad selector because the exploratory spike found them incomplete. A migrated pool remains evidence about the same mint and is not a second cohort member.

## OHLCV fields

The v2 snapshot contains individual daily OHLCV rows for the earliest base-token pool and separate main-pool rows where captured. The dashboard charts open, high, low, close, and reported USD volume for one mint and pool series at a time. Cohort summaries count returned candle-bearing dates per mint and report how many mints have at least one returned candle. A missing calendar date may reflect source coverage or no returned candle; it is not treated as zero volume or proven inactivity. The dashboard does not claim an active-day rate or retention curve.

The primary record count and volume cover the earliest pool. The v2 capture also includes a separate main-pool series for eight mints; it is kept separate and is never added to earliest-pool statistics. The source lists more than one base-token pool for 128 mints, including 12 with a migration destination; these selected pool series do not represent complete token-wide trading activity. The normalized `observedBasePoolCount` exposes the multi-pool context. The v2 capture corrected first/last candle timestamp bounds for 867 rows, and the importer verifies each array is strictly ordered and matches its recorded endpoints.

The dashboard also computes latest-candle recency as `currentSnapshot.observedAt - ohlcvSummary.windowEndAt`. It reports the median age in hours and the share of tokens whose latest record is less than 24 hours old, with the valid timestamp-pair count as the denominator. A missing timestamp or a candle later than the snapshot time is unknown. This is a source-freshness measure, not retention or proof of trading on every day in the window.

OHLCV describes trading price/volume history, not historical reserve. The exploratory spike checked whether reserve snapshots could be recovered at D7/D30 and found no reliable historical reserve field. Liquidity add/remove events omit swaps and are not a substitute for full reserve snapshots.

## Current snapshot fields

Current values were collected at the snapshot time:

- `reserveUsd`: total reported reserve across the token's observed base-token pools.
- `holderCount`: reported holder count for the mint.
- `volume24hUsd`: 24-hour volume for the earliest origin pool.

These fields have different scopes and remain separate. They are not historical D7/D30 measurements and are not combined into a health score. Reserve is pool liquidity, not token valuation; similar reserves can reflect common pool mechanics. For holders, the dashboard reports median, mean, and share with one or fewer holders. For 24-hour volume, it reports median, mean, and share above zero so a zero median is not mistaken for an all-zero cohort. Each rate uses only tokens with a valid value for that field, and the dashboard shows the denominator.

## Coverage and missing data

The app reports each cohort's captured mint count and whether the collector marked it as a bounded sample or census. Daily-history coverage means the number of mints with at least one returned earliest-pool candle divided by the cohort mint count; it is not coverage of all calendar days in the cohort window. The median candle-bearing dates per mint counts returned records only. Current-snapshot means, medians, and rates use per-field sample sizes. Invalid cohort metadata is isolated and displayed as invalid rather than stopping other cohort summaries.

Unknown is never converted to zero. The D7 Pump.fun cap and small D30 LaunchLab group are disclosed alongside the comparison. Results are descriptive and may reflect selection or indexing bias.

## Reproducibility and attribution

`data/raw/snapshot-2026-12-11-v2.json` is the source file; the original v1 is retained for comparison. Run `npm.cmd run import:snapshot` to validate v2 and deterministically regenerate `data/cohorts.json`. The importer checks group counts, unique mint addresses, pool-origin evidence, daily candle shape/order, timestamps, candle counts, and OHLC bounds. The app runs offline and does not need an API credential.

**Market data provided by CoinGecko.** Keep this attribution visible in the app, screenshots, and submission. The source selection used `GET /onchain/pools/megafilter` with age filters, then token information, token pool listings, launchpad details, and daily pool OHLCV. The exploratory spike used about 60 read-only calls across 17 mints. The collector did not include a call total for the full 1,190-mint capture, so none is asserted.
