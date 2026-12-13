# Long Tail Analytics submission

## Project overview

Solana Launchpad Cohort Lens compares CoinGecko Onchain observations for 1,190 Solana token mints from Pump.fun and Raydium LaunchLab. The dashboard compares four D7 and D30 pool-age groups, displays how recently CoinGecko returned a daily candle, and keeps current reserve, holders, and volume separate from the historical candle counts.

The app builds and runs offline with Node.js 20 or later. The public data file contains cohort aggregates from the verified source snapshot. It includes all four groups and their original counts. Individual mint and candle records are held in the research checkout. See [README](./README.md) and [methodology](./METHODOLOGY.md).

## What we found

In the D7 groups, Pump.fun registered positive 24-hour origin-pool volume for 181 of 498 mints (36.3%), while LaunchLab registered it for 12 of 315 (3.8%). Median 24-hour origin-pool volume was zero in all four groups. In D30 LaunchLab, one mint out of seven accounts for the 14.3% share, so that comparison is sensitive to a single record.

The D7 Pump.fun group is a bounded sample and can reflect API ordering. The other three groups use collector-reported census labels. Missing candle dates are unknown and the snapshot cannot establish retention or causal differences between launchpads.

## Review materials

- [README with setup and three screenshots](./README.md)
- [Cohort selection, definitions, and source limitations](./METHODOLOGY.md)
- [Demo walkthrough script](./DEMO_SCRIPT.md)
- [Market data powered by CoinGecko API](https://www.coingecko.com/en/api), also linked below the dashboard chart

## Public release

- Source and methodology: [GitHub repository](https://github.com/elinazahra/solana-launchpad-cohort-lens/tree/public-release)
- Live offline dashboard: [GitHub Pages demo](https://elinazahra.github.io/solana-launchpad-cohort-lens/)
- Screenshots: [desktop dashboard](./screenshots/cohort-lens-dashboard.png), [mobile dashboard](./screenshots/cohort-lens-mobile.png), and [cohort signals](./screenshots/cohort-lens-signals.png)
- Walkthrough: [script](./DEMO_SCRIPT.md). The separate recorded video walkthrough still needs to be supplied to the bounty submission.

The app is public and live. The bounty submission has not been sent.
