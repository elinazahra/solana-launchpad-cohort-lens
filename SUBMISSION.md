# Long Tail Analytics submission package

**Project:** Solana Launchpad Cohort Lens
**Track:** Long Tail Analytics
**Submission deadline:** 15 December 2026, 23:59 UTC
**Status:** The public dashboard is live on GitHub Pages (https://elinazahra.github.io/solana-launchpad-cohort-lens/) and the public source is on the public-release branch. The dashboard gate passes: the local app and static build work offline from the CoinGecko snapshot, the Solana cohort context is visible, attribution links beside the chart, and 16/16 tests pass. The Superteam Earn submission is pending.

## Project summary

Cohort Lens is an offline-capable Solana cohort viewer using CoinGecko Onchain data. It compares Pump.fun and Raydium LaunchLab mints in D7-age and D30-age windows, charts each mint's daily OHLCV records, keeps current reserve, holder, and 24-hour-volume measurements separate, and preserves pool-origin and migration evidence. It does not claim historical reserve survival or token retention.

## Data and method

The v2 snapshot was captured at 2026-12-11 17:14 UTC and contains 1,190 unique mints. All mints and non-OHLCV fields match v1. The new capture adds 5,272 earliest-pool candles and 34 candles from separate main-pool series for eight mints. D7 Pump.fun is a 498-mint capped sample from a set reported above 10,000 pools and may be biased by API ordering. The other three groups are collector-reported censuses; D30 LaunchLab has only seven mints and is marked low-n.

All mints have at least one returned earliest-pool candle. Median returned candle-bearing dates per mint are 4 (D7 Pump.fun), 1 (D7 LaunchLab), 4 (D30 Pump.fun), and 7 (D30 LaunchLab, n=7). Missing calendar dates are unknown and are not treated as zero-volume or inactive days. These are source-record counts, not active-day rates or retention.

The 24-hour-volume median is $0 in all four cohorts, while the positive-volume share is 36.3%, 3.8%, 20.0%, and 14.3%, respectively. With the corrected v2 timestamp bounds, the share with a latest earliest-pool candle under 24 hours is 32.1%, 3.2%, 17.0%, and 14.3%. These descriptive freshness percentages are not retention rates. Current reserve and holder values are snapshot-time fields, not historical D7/D30 measurements.

The source selection used CoinGecko Onchain's global `/onchain/pools/megafilter` route with pool-age filters, followed by token information, pool listings, launchpad details, and daily pool OHLCV. **Market data provided by CoinGecko.**

See [METHODOLOGY.md](./METHODOLOGY.md), [data/SCHEMA.md](./data/SCHEMA.md), and [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).

## Release evidence checklist

- Offline full-data release bundle: [cohort-lens-submission.zip](./release/cohort-lens-submission.zip) (source, v1/v2 raw captures, normalized snapshot with per-mint records, tests, docs, screenshots, and demo preview). Its SHA-256 is recorded beside the artifact in [release/cohort-lens-submission.sha256](./release/cohort-lens-submission.sha256). The package was rebuilt from this tree and verified by clean extraction (16/16 tests).
- Superseded aggregate-only demo candidate: [cohort-lens-public-demo.zip](./release/cohort-lens-public-demo.zip) (kept for history; the live Pages demo now serves the full verified records). SHA-256: `644566E44651235FFDCBC778940706CCDB498232B301BCAF4B28B7084B147549`.
- Public repository: [elinazahra/solana-launchpad-cohort-lens](https://github.com/elinazahra/solana-launchpad-cohort-lens)
- Recorded visual preview: [cohort-lens-preview.webm](./demo/cohort-lens-preview.webm) (14 seconds; five captioned views). Public demo: https://elinazahra.github.io/solana-launchpad-cohort-lens/
- Dashboard overview: [cohort-lens-dashboard.png](./screenshots/cohort-lens-dashboard.png)
- Mobile viewport (390px) layout and navigation drawer: [cohort-lens-mobile.png](./screenshots/cohort-lens-mobile.png), [cohort-lens-mobile-drawer.png](./screenshots/cohort-lens-mobile-drawer.png)
- Cohort signal bars and low-n treatment: [cohort-lens-signals.png](./screenshots/cohort-lens-signals.png)
- Cohort share chart: [cohort-lens-chart.png](./screenshots/cohort-lens-chart.png)
- Responsive launchpad comparison: [desktop](./screenshots/cohort-lens-comparison.png), [mobile cards](./screenshots/cohort-lens-mobile-comparison.png)
- Mint-level OHLCV chart: [cohort-lens-mint-chart.png](./screenshots/cohort-lens-mint-chart.png)
- Mint-level origin, migration, OHLCV, and current snapshot evidence: [cohort-lens-evidence.png](./screenshots/cohort-lens-evidence.png)
- CoinGecko attribution: the app shows a linked “Powered by CoinGecko API” line below the cohort chart, and the README repeats the link beside its four dashboard screenshots.
- Independent review: OpenCode reviewed the v2 app/data and route safety. 16/16 tests pass; the release ZIP was regenerated from this tree and verified by clean extraction (16/16 tests inside the archive).
- Local static preview: the project-path homepage, CSS, JavaScript, cohort summary JSON, and methodology all return HTTP 200. The static summary contains four cohorts and does not require an API key.

## Submission links

- Local package: `release/cohort-lens-submission.zip`
- Repository: https://github.com/elinazahra/solana-launchpad-cohort-lens
- Public source branch: https://github.com/elinazahra/solana-launchpad-cohort-lens/tree/public-release
- Demo preview: `demo/cohort-lens-preview.webm`
- Public demo link: https://elinazahra.github.io/solana-launchpad-cohort-lens/
- Bounty submission: pending
