# Solana Launchpad Cohort Lens

Cohort Lens compares how much activity is observable in CoinGecko Onchain data for Pump.fun and Raydium LaunchLab. It covers four Solana cohorts across two launch-age windows and keeps observed daily candles separate from current liquidity, holder count, and origin-pool volume.

## Run offline

Requires Node.js 20 or later. The release includes verified aggregate data for all four cohorts. No install step, API key, or internet access is needed.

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

## How CoinGecko and Solana are used

The project uses CoinGecko Onchain pool filters for Solana to establish pool age and DEX, then token information, pool listings, launchpad details, and daily OHLCV for each mint's earliest observed base-token pool. The public release includes cohort totals, summary statistics, and source coverage. The full local research checkout holds the individual Solana mint and OHLCV records. See [Methodology](./METHODOLOGY.md) for the field definitions and caveats.

Market data is **[Powered by CoinGecko API](https://www.coingecko.com/en/api)**. The dashboard includes the same attribution beside the chart.

## Dashboard views

These desktop and mobile views were captured during development with the same cohort snapshot.

![Four D7 and D30 cohort cards and the desktop section rail](./screenshots/cohort-lens-dashboard.png)

![Mobile dashboard with the section menu and stacked cohort cards](./screenshots/cohort-lens-mobile.png)

![Mobile volume and candle freshness chart with the small D30 LaunchLab cohort marked](./screenshots/cohort-lens-signals.png)

## Project scope

The cohort dashboard, snapshot importer, metrics, and methodology were built for Long Tail Analytics. The previous Solana Token Analyzer project is separate. The public release builds from the supplied verified cohort aggregates and makes no live market-data requests.

The [submission notes](./SUBMISSION.md) and [walkthrough script](./DEMO_SCRIPT.md) describe the results and demo.
