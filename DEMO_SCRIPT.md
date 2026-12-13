# Solana Launchpad Cohort Lens · Video walkthrough

[English captions](./demo/Cohort-Lens-Demo.en.srt) · [Open the dashboard](https://elinazahra.github.io/solana-launchpad-cohort-lens/)

The 2 minute 17 second recording uses the Solana snapshot from 11 December 2026 at 17:14 UTC. [Powered by CoinGecko API](https://www.coingecko.com/en/api).

## 00:00 · Overview

What can a zero hide? Cohort Lens compares four groups of Solana tokens. In every group, the median trading volume over twenty-four hours was zero dollars.

## 00:12 · Volume and freshness

Look at the green bars. Among week-old launches, thirty-six point three percent of our Pump.fun sample had volume in their original pools.

## 00:21 · Launchpad comparison

For Raydium LaunchLab, it was three point eight percent. The same median hides a very different picture.

## 00:29 · History coverage

CoinGecko's on-chain API returned at least one daily candle for each of the one thousand one hundred and ninety tokens. Let's see what those candles tell us.

## 00:39 · Mint evidence

Let's follow one token. Its Solana mint address connects the original pool, any migration, and the price history. Even if the pool changes, we count the token once.

## 00:50 · Address lookup

Paste the mint address, and we get one match. On the right, zero dollars in the last day. Yet six daily candles show over eighteen hundred dollars in total.

## 01:02 · Sort the sample

Clear the search. We can sort by the most recent candle, or by trading volume. The busiest pool in this sample reported nearly sixty-seven thousand dollars in a single day.

## 01:13 · First chart

Back to our first token. See that tall green bar? The first day accounts for almost ninety-nine percent of the volume across all six candles.

## 01:22 · Second chart

Here's a similar spike in another pool. The bars show trading volume. The candles above them show how prices moved.

## 01:30 · LaunchLab D7

Among week-old LaunchLab tokens, the median was just one daily candle. Here's an example. A missing date leaves us with an unanswered question. Did anyone trade that day?

## 01:42 · Pump.fun D30

Now take a separate group of tokens, around thirty days old. One in five on Pump.fun showed volume in its original pool.

## 01:50 · LaunchLab D30

On LaunchLab, only one of seven did. With a group this small, one more would double the share.

## 01:57 · Scope and limits

Sampling matters, too. We capped the week-old Pump.fun sample at twenty-five pages. The order of results may favor busier pools.

## 02:07 · Close

Cohort Lens works offline. Open the December eleventh snapshot, pick a mint, and see for yourself what a zero can hide.

Narration generated with ElevenLabs using the Gordon voice.

## Check the example

Open Pump.fun D7 and search for `124J9tvdWfkriGT53rTYtB2ChUNQj8hV3jZeNr1Gpump`. Choose **View OHLCV**. The six returned candles sum to $1,841.95. December 4 accounts for $1,818.62, or 98.7% of the total. The snapshot shows $0 in the preceding 24 hours. There is no candle for December 9, so trading on that date is unknown.
