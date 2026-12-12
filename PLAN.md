# Delivery plan: December 15

## Target

Deliver a separate Long Tail Analytics project by December 15, 2026: a public repository and runnable offline app comparing Solana launchpad age cohorts, with CoinGecko attribution, reproducible methodology, screenshots, a walkthrough under three minutes, and a release-ready submission package. The existing Solana Token Analyzer repository stays private and unchanged.

## Data decision

Muse's read-only spike covered 17 mints (10 Pump.fun, 7 Raydium LaunchLab). Launch origin and migration can be traced, but tested CoinGecko fields do not establish historical D7/D30 reserve. The original historical-liquidity-survival framing is rejected. Snapshot v2 has the same 1,190 mints and non-OHLCV fields as v1, plus daily candle arrays (5,272 earliest-pool and 34 separate main-pool candles). The app charts returned OHLCV rows, counts candle-bearing dates, keeps current reserve, holder count, and 24-hour volume separate, and treats missing dates as unknown rather than inactive. Do not repeat the same capture.

The D7 Pump.fun group is a 498-mint bounded sample from a set reported above 10,000 pools, capped at 25 pages with possible API-order bias. The other three groups are collector-reported censuses: D7 LaunchLab 315, D30 Pump.fun 370, and D30 LaunchLab 7.

## Owners

- **Codex PC:** own the standalone app, deterministic importer, normalized snapshot, validation, integration, and regression pass.
- **Muse:** delivered the sanitized cohort snapshot; no duplicate capture is needed. Keep credentials out of reports.
- **OpenCode PC:** completed two read-only reviews. Review the integrated snapshot, README, and demo package once the next build is ready.
- **Pey:** review the release candidate before publication and help with local environment setup only if needed.

## Schedule and exit gates

- **Dec 11 — foundation:** separate project scaffold, conservative unknown handling, local smoke checks, and ownership. Done.
- **Dec 12 — scope/data gate and build:** validate the source snapshot and per-mint mapping; render OHLCV summaries and the distinct current snapshot. In progress.
- **Dec 13 — hardening:** resolve review findings, test per-cohort invalid handling, confirm importer repeatability and clean offline start, and document source limits.
- **Dec 14 — release candidate:** OpenCode review, resolve findings, run from a clean checkout, capture 2–4 screenshots, record the short walkthrough, and verify attribution.
- **Dec 15 — delivery:** final regression and source/credential scan, publish the approved new repository and demo, then submit the bounty package with evidence and links.

## Quality gates

1. Identify assets by Solana mint address. Establish origin from earliest base-token pool evidence and launchpad details; ticker and name are labels only.
2. Follow the same mint through migration and record the destination pool; never count migration as a new launch.
3. Use the global pool megafilter and recorded pool-age windows. Do not rely on incomplete launchpad category tags or the network-scoped megafilter route that returned 404 in the spike.
4. Treat the 150–190-hour and 700–740-hour groups as launch-age cohorts, not historical reserve measurements.
5. Daily OHLCV rows are available in v2. Chart returned candles per mint and pool; report candle-bearing dates and mint-level data coverage without treating missing calendar dates as inactive or claiming retention.
6. Show reserve, holder, and 24-hour-volume distributions separately. Explain that reserve is pool liquidity rather than token valuation; do not invent a composite score.
7. Report mint counts, age ranges, sample/census status, daily-history coverage, per-field sample sizes, unknowns, snapshot time, and source fields.
8. Never put the API credential in source, frontend code, a file, URL, screenshot, repository, or team message.

## Judge-facing acceptance criteria

- **Usefulness:** answer what OHLCV candle counts and reported volume are present across launch-age cohorts and what current reserve/holder fields show.
- **CoinGecko at work:** use global pool discovery, OHLCV, and supported current fields; disclose source limitations and attribute CoinGecko.
- **End-to-end execution:** a clean checkout starts in offline snapshot mode without credentials, and the importer reproduces the normalized manifest.
- **Solana integration:** show the mint, originating pool evidence, and any migration destination pool.
- **Design and demo:** present one clear comparison in a walkthrough under three minutes, supported by 2–4 screenshots.
- **Analytics track:** show sample/census caveats, OHLCV-summary coverage, missing-data treatment, and snapshot context.
