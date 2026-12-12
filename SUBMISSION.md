# Long Tail Analytics submission package

**Project:** Solana Launchpad Cohort Lens
**Track:** Long Tail Analytics
**Submission deadline:** 15 December 2026, 23:59 UTC
**Status:** v2 daily-candle release candidate has passed a 390px mobile viewport check and clean extracted-bundle test. The public repository is live and the final package is checked in at `release/cohort-lens-submission.zip`. Demo video/link and bounty submission remain pending.

## Project summary

Cohort Lens is an offline-capable Solana cohort viewer using CoinGecko Onchain data. It compares Pump.fun and Raydium LaunchLab mints in D7-age and D30-age windows, charts each mint's daily OHLCV records, keeps current reserve, holder, and 24-hour-volume measurements separate, and preserves pool-origin and migration evidence. It does not claim historical reserve survival or token retention.

## Data and method

The v2 snapshot was captured at 2026-12-11 17:14 UTC and contains 1,190 unique mints. All mints and non-OHLCV fields match v1. The new capture adds 5,272 earliest-pool candles and 34 candles from separate main-pool series for eight mints. D7 Pump.fun is a 498-mint capped sample from a set reported above 10,000 pools and may be biased by API ordering. The other three groups are collector-reported censuses; D30 LaunchLab has only seven mints and is marked low-n.

All mints have at least one returned earliest-pool candle. Median returned candle-bearing dates per mint are 4 (D7 Pump.fun), 1 (D7 LaunchLab), 4 (D30 Pump.fun), and 7 (D30 LaunchLab, n=7). Missing calendar dates are unknown and are not treated as zero-volume or inactive days. These are source-record counts, not active-day rates or retention.

The 24-hour-volume median is $0 in all four cohorts, while the positive-volume share is 36.3%, 3.8%, 20.0%, and 14.3%, respectively. With the corrected v2 timestamp bounds, the share with a latest earliest-pool candle under 24 hours is 32.1%, 3.2%, 17.0%, and 14.3%. These descriptive freshness percentages are not retention rates. Current reserve and holder values are snapshot-time fields, not historical D7/D30 measurements.

The source selection used CoinGecko Onchain's global `/onchain/pools/megafilter` route with pool-age filters, followed by token information, pool listings, launchpad details, and daily pool OHLCV. **Market data provided by CoinGecko.**

See [METHODOLOGY.md](./METHODOLOGY.md), [data/SCHEMA.md](./data/SCHEMA.md), and [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).

## Release evidence checklist

- Offline release bundle: [cohort-lens-submission.zip](./release/cohort-lens-submission.zip) (source, v1 and v2 raw captures, normalized snapshot, tests, docs, and screenshots; excludes `.git` and `node_modules`). SHA-256: `40F6E90D17CA555F5C29CA2D35859A021F170622B261EA742EABB50BAE80F3E8`.
- Public repository: [elinazahra/solana-launchpad-cohort-lens](https://github.com/elinazahra/solana-launchpad-cohort-lens)
- Live or recorded demo: pending
- Dashboard overview: [cohort-lens-dashboard.png](./screenshots/cohort-lens-dashboard.png)
- Mobile viewport (390px) layout: [cohort-lens-mobile.png](./screenshots/cohort-lens-mobile.png)
- Cohort signal bars and low-n treatment: [cohort-lens-signals.png](./screenshots/cohort-lens-signals.png)
- Cohort share chart: [cohort-lens-chart.png](./screenshots/cohort-lens-chart.png)
- Mint-level OHLCV chart: [cohort-lens-mint-chart.png](./screenshots/cohort-lens-mint-chart.png)
- Mint-level origin, migration, OHLCV, and current snapshot evidence: [cohort-lens-evidence.png](./screenshots/cohort-lens-evidence.png)
- CoinGecko attribution in the app footer: [cohort-lens-attribution.png](./screenshots/cohort-lens-attribution.png)
- Independent review: Muse verified UI content. OpenCode independently verified the public repository, final package hash, extracted tests, offline API, and credential scan.
- Clean offline run and test result: verified from the rebuilt extracted bundle; 15/15 tests pass and no API key is required.
- Local API smoke: `/api/health` and `/api/cohorts` return 200 from the v2 manifest; browser shows 4 cohorts, 1,190 mints, and 5,306 candles.

## Submission links

- Local package: `release/cohort-lens-submission.zip`
- Repository: https://github.com/elinazahra/solana-launchpad-cohort-lens
- Demo: pending
- Bounty submission: pending
