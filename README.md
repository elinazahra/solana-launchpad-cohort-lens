# Solana Launchpad Cohort Lens

A standalone Long Tail Analytics project for comparing CoinGecko Onchain observations from Pump.fun and Raydium LaunchLab age cohorts. The offline-capable app shows daily OHLCV charts separately from current reserve, holder count, and origin-pool 24-hour volume.

## Quick start

Requires Node.js 20 or later. The project has no runtime dependencies, needs no install step, and requires no API key to run the bundled snapshot.

```powershell
npm.cmd test
npm.cmd run import:snapshot
npm.cmd start
```

Open <http://127.0.0.1:4173>. The local app reads the checked-in snapshot and makes no live CoinGecko requests. `npm.cmd run import:snapshot` deterministically regenerates the normalized manifest from the raw capture.

For a hosted Node runtime, set `HOST=0.0.0.0` and use the platform-provided `PORT`. The local server still reads the full bundled snapshot. To build the public static demo, run `npm.cmd run build:static`; it includes the verified cohort summaries, the per-mint records, methodology, and relative asset paths for a GitHub Pages project URL. Run `npm.cmd run preview:static` to check that build locally. The GitHub Pages workflow is `.github/workflows/pages.yml`. `.env.example` documents that no secret is required; environment files are not loaded by the app.

## Snapshot and cohort limits

The v2 snapshot was captured at **2026-12-11 17:14 UTC** and contains 1,190 unique Solana mints across four groups:

| Age window | Launchpad | Mints | Capture note |
| --- | --- | ---: | --- |
| D7-age, 150-190 hours | Pump.fun | 498 | Bounded sample, capped at 25 pages; API order may favour higher-volume pools. The eligible set was reported as over 10,000 pools. |
| D7-age, 150-190 hours | Raydium LaunchLab | 315 | Collector-reported census |
| D30-age, 700-740 hours | Pump.fun | 370 | Collector-reported census |
| D30-age, 700-740 hours | Raydium LaunchLab | 7 | Collector-reported census; small comparison group |

The census labels reflect the collector's report. D30 LaunchLab has only seven mints and is marked low-n. The v2 capture contains 5,306 observed daily candles: 5,272 for earliest pools and 34 for separate main-pool series across eight mints. This is descriptive analysis, not a matched or causal launchpad comparison. See [METHODOLOGY.md](./METHODOLOGY.md) for selection and field limitations and [data/SCHEMA.md](./data/SCHEMA.md) for the normalized record contract.

## How CoinGecko API is used

The collection used CoinGecko Onchain's global `GET /onchain/pools/megafilter` route with Solana network and pool-creation-age filters, then token information, token pool listings, launchpad details, and daily OHLCV for each earliest base-token pool. A separate main-pool OHLCV series is retained where it was captured. The v2 capture adds daily candle rows and fixes first/last candle timestamp bounds; all 1,190 mints and other per-mint fields were carried forward from v1.

A small exploratory spike tested 17 mints with about 60 read-only calls. Muse captured the 1,190-mint snapshot in its authorized environment. The delivered snapshot does not include the full capture's API call count, so none is estimated. The app and importer do not call CoinGecko, and no credential is needed to run the project. **Market data provided by CoinGecko.** Attribution is visible in the app and must remain in screenshots and any demo.

The local Node app reads the complete offline snapshot. The public static build emits the verified cohort summaries together with the per-mint origin, migration, current-snapshot, and daily OHLCV records; no mint rows or candle series are omitted.

## How Solana is used

The cohorts contain Solana token mints and pools associated with Pump.fun and Raydium LaunchLab. The app preserves mint and pool addresses, DEX, pool creation time, origin evidence, migration fields, and Solscan links so reviewers can inspect the referenced Solana assets. The project does not query an RPC node, connect a wallet, sign transactions, or independently verify chain state; the displayed market and pool observations come from CoinGecko Onchain and retain that source attribution.

## What was built for this project

Since the project began on 1 December 2026, the work has produced a separate cohort-analysis app, a deterministic snapshot importer and validation path, per-cohort metrics with explicit unknown handling, cohort comparison charts, mint-level OHLCV charts, searchable and sortable pool evidence, an offline read-only API, methodology and attribution docs, and a clean release/test package. The app separates historical daily candle records from current snapshot measurements and avoids inferring inactivity or retention from missing dates.

## Explore the demo

[Open the dashboard](https://elinazahra.github.io/solana-launchpad-cohort-lens/) · [14-second visual preview](./demo/cohort-lens-preview.webm) · [Narrated walkthrough](./DEMO_SCRIPT.md) · [English captions](./demo/Cohort-Lens-Demo.en.srt)

All four cohorts had a $0 median 24-hour origin-pool volume. In the D7 groups, 181 of 498 Pump.fun mints and 12 of 315 LaunchLab mints had positive volume. Search for `124J9tvdWfkriGT53rTYtB2ChUNQj8hV3jZeNr1Gpump` in Pump.fun D7 and choose **View OHLCV**. Its six daily candles total $1,841.95 despite a $0 snapshot value. **Close chart** returns to the evidence table.

This repository includes the research inputs and importer. The [public-release branch](https://github.com/elinazahra/solana-launchpad-cohort-lens/tree/public-release) contains the standalone dashboard. GitHub Pages serves the `gh-pages` branch.

## Dashboard screenshots

Market data in these views is **[Powered by CoinGecko API](https://www.coingecko.com/en/api)**; the live dashboard also links this attribution beside its cohort chart.

The desktop section rail stays visible while scrolling. The 11-column comparison table fits the 1,112 px content area at a 1,357 px viewport; at 390 px it becomes readable metric cards with no page-level horizontal overflow. The navigation becomes a drawer, and the 498-row Pump.fun D7 evidence table stays collapsed until expanded. These screenshots use the current snapshot and responsive layout.

### Desktop overview

![Cohort Lens desktop dashboard with sticky section navigation](./screenshots/cohort-lens-dashboard.png)

### Mobile layout

![Cohort Lens at a 390 px mobile viewport](./screenshots/cohort-lens-mobile.png)

### Cohort signals and comparison

![Observed volume and source freshness across four cohorts](./screenshots/cohort-lens-signals.png)

![Eleven-column launchpad comparison at desktop width without horizontal scrolling](./screenshots/cohort-lens-comparison.png)

## Reuse and project separation

The existing private Solana Token Analyzer repository remains private and untouched. This project does not reuse its frontend, backend, or credentials. It uses the v1 market-data fields carried into the Muse-provided v2 snapshot; v2 adds the daily OHLCV rows and corrected candle bounds. The Cohort Lens application code, UI, metrics, importer, tests, and documentation are separate new work. No API key, wallet secret, database URL, or synthetic market observation belongs in the public project.

## What the metrics mean

The dashboard counts returned candle-bearing dates per mint. These are observed source records, not proof of continuous trading. Missing calendar dates remain unknown and are not treated as inactive or zero-volume. The app does not claim active-day rates or retention. It separately calculates the age of each mint's latest earliest-pool candle relative to the snapshot timestamp and reports median hours plus the share under 24 hours as a freshness proxy.

The source lists multiple base-token pools for 128 mints, including 12 with a migration destination; activity from other pools remains outside earliest-pool summaries. Only eight mints have a separately captured main-pool OHLCV series. The app displays the observed base-token-pool count and keeps main-pool history separate from earliest-pool metrics.

Reserve, holder count, and 24-hour volume are current snapshot fields, not historical D7/D30 reserve. Reserve is summed across observed base-token pools, while 24-hour volume is for the earliest origin pool. Each statistic uses known values only and displays its denominator. Reserve is pool liquidity, not token valuation; similar values may reflect pool mechanics. A zero median 24-hour volume does not mean every token has zero volume because the app also reports the positive-volume share.

## Mint-level evidence

Open a cohort to inspect mint and pool addresses with Solscan links, copy a mint address, and review origin, migration, OHLCV, and current-snapshot evidence. Each mint has an on-demand OHLCV candlestick and volume chart. Search matches mint and pool addresses; sorting supports mint address, latest-candle recency, and 24-hour origin-pool volume. Token names and tickers are not rendered in the interface, while the source records remain in the bundled snapshot.

The selected evidence sort is remembered in the browser. The per-mint chart uses raw daily candles from the v2 capture; the cohort-share chart is a separate descriptive comparison.
