# Solana Launchpad Cohort Lens

Cohort Lens compares how much activity is observable in CoinGecko Onchain data for Pump.fun and Raydium LaunchLab. It covers four Solana cohorts across two launch-age windows and keeps observed daily candles separate from current liquidity, holder count, and origin-pool volume.

## Run offline

Requires Node.js 20 or later. The release includes all verified cohort summaries, mint-level origin and migration evidence, current snapshots, and captured candle series. No install step, API key, or internet access is needed.

    npm test
    npm start

Open <http://127.0.0.1:4175/solana-launchpad-cohort-lens/>. For static hosting, run npm run build:static and serve the contents of dist/.

## What the snapshot shows

The source snapshot was captured on 11 December 2026 at 17:14 UTC. The project summarizes 1,190 unique Solana mints and 5,272 daily origin-pool candles. A further 34 candles from eight main-pool series were analyzed separately.

| Pool age | Launchpad | Mints | Median returned candle dates |
| --- | --- | ---: | ---: |
| D7 (150-190 hours) | Pump.fun | 498 | 4 |
| D7 (150-190 hours) | Raydium LaunchLab | 315 | 1 |
| D30 (700-740 hours) | Pump.fun | 370 | 4 |
| D30 (700-740 hours) | Raydium LaunchLab | 7 | 7 |

The D7 Pump.fun sample was capped at 25 pages. The collector reported over 10,000 eligible pools, so API ordering can influence which pools appear. The other cohorts are collector-reported censuses. The seven-mint group gives limited evidence for comparing launchpads. Missing dates remain unknown. Candle freshness describes the source records and cannot establish retention or a causal difference between launchpads.

## How CoinGecko API is used

CoinGecko Onchain's global /onchain/pools/megafilter route discovers pools by creation age and DEX. The research then uses token information, pool listings, launchpad details, and daily OHLCV for each mint's earliest observed base-token pool. The four cohort summaries and their underlying per-mint records in this release are calculated from the verified capture. The app runs offline and makes no live API requests. See [Methodology](./METHODOLOGY.md) for the endpoints, field definitions, and caveats.

Market data is **[Powered by CoinGecko API](https://www.coingecko.com/en/api)**. The dashboard includes the same attribution beside the chart.

## How Solana is used

The cohort dataset contains Solana token mint and pool observations for Pump.fun and Raydium LaunchLab. Pool age and originating launchpad define the four Solana cohorts, and daily pool OHLCV provides the historical observations. The public dashboard includes per-mint origin evidence, captured migration destinations, current snapshot values, and candle charts. Reserve and holder values describe the source snapshot time. It does not query a Solana RPC node, verify the live chain, or connect a wallet, so the source and limits of those observations remain explicit.

## What we built from 1 December 2026

This is a new project for the Long Tail Analytics entry, begun on 1 December 2026. Work produced a source-snapshot importer and validation, four cohort summaries, daily candle and current-snapshot metrics, a responsive offline dashboard with mint-level evidence, a static public build, and documentation of sample selection, attribution, and missing-data limits. The earlier Solana Token Analyzer is a separate project. This release uses verified captured records and makes no live market-data requests.

## Dashboard views

These desktop and mobile views were captured during development with the same cohort snapshot.

![Four D7 and D30 cohort cards and the desktop section rail](./screenshots/cohort-lens-dashboard.png)

![Mobile dashboard with the section menu and stacked cohort cards](./screenshots/cohort-lens-mobile.png)

![Mobile volume and candle freshness chart with the small D30 LaunchLab cohort marked](./screenshots/cohort-lens-signals.png)

The [submission notes](./SUBMISSION.md) and [walkthrough script](./DEMO_SCRIPT.md) describe the results and demo.
