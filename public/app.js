const health = document.querySelector("#health");
const updated = document.querySelector("#updated");
const snapshotVersion = document.querySelector("#snapshotVersion");
const candleCount = document.querySelector("#candleCount");
const count = document.querySelector("#count");
const rows = document.querySelector("#rows");
const details = document.querySelector("#details");
const signals = document.querySelector("#signals");
const conclusions = document.querySelector("#conclusions");
const soWhat = document.querySelector("#soWhat");
const cohortChart = document.querySelector("#cohortChart");
const notice = document.querySelector("#notice");
const noticeText = document.querySelector("#noticeText");
const navToggle = document.querySelector("#navToggle");
const sectionNav = document.querySelector("#sectionNav");
const navScrim = document.querySelector("#navScrim");
const navClose = document.querySelector("#navClose");

function setActiveSection(id) {
  for (const link of sectionNav.querySelectorAll("a[href^='#']")) {
    if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function setDrawerOpen(open) {
  document.body.classList.toggle("nav-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close section menu" : "Open section menu");
  navScrim.hidden = !open;
  if (open) sectionNav.querySelector("a")?.focus();
  else if (sectionNav.contains(document.activeElement)) navToggle.focus();
}

navToggle.addEventListener("click", () => setDrawerOpen(navToggle.getAttribute("aria-expanded") !== "true"));
navClose.addEventListener("click", () => setDrawerOpen(false));
navScrim.addEventListener("click", () => setDrawerOpen(false));
sectionNav.querySelectorAll("a[href^='#']").forEach(link => {
  link.addEventListener("click", () => {
    setActiveSection(link.hash.slice(1));
    if (window.matchMedia("(max-width: 1355px)").matches) setDrawerOpen(false);
  });
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.body.classList.contains("nav-open")) setDrawerOpen(false);
});

const navSections = [...sectionNav.querySelectorAll("a[href^='#']")]
  .map(link => document.querySelector(link.hash))
  .filter(Boolean);
function updateActiveFromViewport() {
  const line = window.innerHeight * 0.28;
  let active = navSections[0];
  for (const section of navSections) {
    if (section.getBoundingClientRect().top <= line) active = section;
    else break;
  }
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = navSections.at(-1);
  if (active) setActiveSection(active.id);
}
let navUpdatePending = false;
function queueNavUpdate() {
  if (navUpdatePending) return;
  navUpdatePending = true;
  requestAnimationFrame(() => {
    navUpdatePending = false;
    updateActiveFromViewport();
  });
}
if ("IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver(queueNavUpdate, { rootMargin: "-18% 0px -72% 0px", threshold: 0 });
  navSections.forEach(section => navObserver.observe(section));
}
window.addEventListener("scroll", queueNavUpdate, { passive: true });
window.addEventListener("resize", queueNavUpdate);
window.addEventListener("hashchange", queueNavUpdate);
queueNavUpdate();

const number = value => Number.isFinite(value) ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value) : "unknown";
const dollars = value => Number.isFinite(value) ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value) : "unknown";
const percent = value => Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : "unknown";
const instant = value => {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return "unknown";
  return `${new Date(value).toISOString().replace("T", " ").slice(0, 16)} UTC`;
};

function cell(value) {
  const td = document.createElement("td");
  if (value !== undefined) td.textContent = value;
  return td;
}

function addressLink(address, kind) {
  const link = document.createElement("a");
  link.href = "https://solscan.io/" + kind + "/" + encodeURIComponent(address);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = address;
  return link;
}

function signalMetric(label, rate, count, sampleSize) {
  const metric = document.createElement("div");
  metric.className = "signal-metric";
  const title = document.createElement("div");
  title.className = "signal-title";
  const name = document.createElement("span");
  name.textContent = label;
  const value = document.createElement("strong");
  value.textContent = percent(rate);
  title.append(name, value);
  const bar = document.createElement("div");
  bar.className = "signal-track";
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", label + ": " + percent(rate));
  const fill = document.createElement("span");
  fill.style.width = Number.isFinite(rate) ? String(Math.max(0, Math.min(1, rate)) * 100) + "%" : "0%";
  bar.append(fill);
  const n = document.createElement("small");
  n.textContent = number(count) + " / " + number(sampleSize) + " mints";
  metric.append(title, bar, n);
  return metric;
}

function renderSignals(cohorts) {
  signals.replaceChildren(...cohorts.filter(cohort => cohort.dataStatus === "valid").map(cohort => {
    const card = document.createElement("article");
    card.className = "signal-card" + (cohort.totalTokens < 30 ? " low-sample" : "");
    const title = document.createElement("h3");
    title.textContent = (cohort.launchpadName ?? cohort.launchpadId) + " · D" + cohort.horizonDays;
    const sample = document.createElement("p");
    sample.textContent = (cohort.captureStatus === "sample" ? "Bounded sample" : "Collector-reported census") + " · n=" + number(cohort.totalTokens) + (cohort.totalTokens < 30 ? " · small group" : "");
    card.append(title, sample,
      signalMetric("Origin-pool 24h volume > $0", cohort.snapshotSummary.volume24hPositiveRate, cohort.snapshotSummary.volume24hPositiveCount, cohort.snapshotSummary.volume24hSampleSize),
      signalMetric("Latest origin-pool candle < 24h", cohort.snapshotSummary.lastCandleWithin24hRate, cohort.snapshotSummary.lastCandleWithin24hCount, cohort.snapshotSummary.lastCandleRecencySampleSize));
    return card;
  }));
}

function renderConclusions(cohorts) {
  conclusions.replaceChildren(...cohorts.filter(cohort => cohort.dataStatus === "valid").map(cohort => {
    const metrics = cohort.dailyOhlcvMetrics ?? {};
    const card = document.createElement("article");
    card.className = "conclusion-card" + (cohort.totalTokens < 30 ? " low-sample" : "");
    const title = document.createElement("h3");
    title.textContent = `${cohort.launchpadName ?? cohort.launchpadId} · D${cohort.horizonDays}`;
    const coverage = document.createElement("strong");
    coverage.textContent = `${number(metrics.mintsWithAnyCandle)} of ${number(metrics.mintHistorySampleSize)} mints have at least one returned origin-pool candle`;
    const detail = document.createElement("p");
    detail.textContent = `Median ${number(metrics.medianCandleDaysPerMint)} candle-bearing dates per mint (range ${number(metrics.minCandleDaysPerMint)}–${number(metrics.maxCandleDaysPerMint)}); ${number(metrics.totalCandleDays)} returned candles across the group.`;
    const caveat = document.createElement("small");
    caveat.textContent = cohort.totalTokens < 30
      ? "Small group (n=7); its comparisons are especially uncertain. Missing dates are unknown, not confirmed inactive."
      : "These count returned daily records, not continuous activity or retention. Missing dates are unknown, not confirmed inactive.";
    card.append(title, coverage, detail, caveat);
    return card;
  }));
}

function renderSoWhat(cohorts) {
  const valid = cohorts.filter(cohort => cohort.dataStatus === "valid");
  if (!valid.length) {
    soWhat.textContent = "No valid cohorts are available for a conclusion.";
    return;
  }
  const totalMints = valid.reduce((sum, cohort) => sum + (Number(cohort.totalTokens) || 0), 0);
  const mintsWithCandles = valid.reduce((sum, cohort) => sum + (Number(cohort.dailyOhlcvMetrics?.mintsWithAnyCandle) || 0), 0);
  const cohortSummaries = valid.map(cohort => {
    const median = Number(cohort.dailyOhlcvMetrics?.medianCandleDaysPerMint);
    const cohortName = `${cohort.launchpadName ?? cohort.launchpadId} D${cohort.horizonDays}`;
    return `${cohortName}: ${Number.isFinite(median) ? number(median) : "unknown"}`;
  });
  const volumeCohorts = valid.map(cohort => ({
    name: `${cohort.launchpadName ?? cohort.launchpadId} D${cohort.horizonDays}`,
    rate: Number(cohort.snapshotSummary?.volume24hPositiveRate)
  })).filter(cohort => Number.isFinite(cohort.rate));
  const volumeFinding = volumeCohorts.length
    ? (() => {
        const lowest = volumeCohorts.reduce((a, b) => b.rate < a.rate ? b : a);
        const highest = volumeCohorts.reduce((a, b) => b.rate > a.rate ? b : a);
        return `Observed snapshot context: positive origin-pool 24h volume ranges from ${percent(lowest.rate)} (${lowest.name}) to ${percent(highest.rate)} (${highest.name}); this is a descriptive spread, not a launchpad ranking.`;
      })()
    : "No comparable positive-volume snapshot rates are available.";
  const samples = valid.filter(cohort => cohort.captureStatus === "sample")
    .map(cohort => `${cohort.launchpadName ?? cohort.launchpadId} D${cohort.horizonDays} (n=${number(cohort.totalTokens)})`);
  const smallGroups = valid.filter(cohort => cohort.totalTokens < 30)
    .map(cohort => `${cohort.launchpadName ?? cohort.launchpadId} D${cohort.horizonDays} (n=${number(cohort.totalTokens)})`);
  const caveats = [];
  if (samples.length) caveats.push(`Bounded sample: ${samples.join(", ")}.`);
  if (smallGroups.length) caveats.push(`Small comparison group: ${smallGroups.join(", ")}.`);
  const coverage = mintsWithCandles === totalMints
    ? `All ${number(totalMints)} included mints have at least one returned earliest-pool candle.`
    : `${number(mintsWithCandles)} of ${number(totalMints)} included mints have at least one returned earliest-pool candle.`;
  const comparisonLimit = caveats.length ? ` ${caveats.join(" ")}` : "";
  soWhat.textContent = `${coverage} Median returned candle-bearing dates per mint by cohort: ${cohortSummaries.join("; ")}. These records describe available source history, not continuous trading or token survival. Missing dates are unknown. ${volumeFinding}${comparisonLimit} The data do not establish which launchpad performs better.`;
}

function renderChart(cohorts) {
  const ns = "http://www.w3.org/2000/svg";
  cohortChart.replaceChildren();
  cohortChart.setAttribute("aria-label", "Cohort comparison of positive origin-pool volume and latest candle freshness");
  const valid = cohorts.filter(cohort => cohort.dataStatus === "valid");
  const chartWidth = 900;
  const left = 170;
  const barWidth = 620;
  const rowHeight = 49;
  const make = (tag, attrs, textContent) => {
    const element = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    if (textContent !== undefined) element.textContent = textContent;
    return element;
  };
  cohortChart.append(make("line", { x1: left, y1: 15, x2: left, y2: 220, stroke: "#52647d", "stroke-width": 1 }));
  cohortChart.append(make("line", { x1: left + barWidth, y1: 15, x2: left + barWidth, y2: 220, stroke: "#52647d", "stroke-width": 1 }));
  cohortChart.append(make("text", { x: left, y: 11, fill: "#94a3b8", "font-size": 11 }, "0%"));
  cohortChart.append(make("text", { x: left + barWidth - 20, y: 11, fill: "#94a3b8", "font-size": 11 }, "100%"));
  valid.forEach((cohort, index) => {
    const y = 27 + index * rowHeight;
    const label = `${cohort.launchpadName ?? cohort.launchpadId} · D${cohort.horizonDays}`;
    const low = cohort.totalTokens < 30;
    cohortChart.append(make("text", { x: 0, y, fill: low ? "#f4d27c" : "#edf2fa", "font-size": 12, "font-weight": low ? 700 : 500 }, label + (low ? " · low n" : "")));
    const volumeRate = Number(cohort.snapshotSummary?.volume24hPositiveRate);
    const freshnessRate = Number(cohort.snapshotSummary?.lastCandleWithin24hRate);
    const volumeWidth = Number.isFinite(volumeRate) ? Math.max(0, Math.min(1, volumeRate)) * barWidth : 0;
    const freshnessWidth = Number.isFinite(freshnessRate) ? Math.max(0, Math.min(1, freshnessRate)) * barWidth : 0;
    cohortChart.append(make("rect", { x: left, y: y + 7, width: barWidth, height: 8, rx: 4, fill: "#263347" }));
    cohortChart.append(make("rect", { x: left, y: y + 7, width: volumeWidth, height: 8, rx: 4, fill: "#71e0ba" }));
    cohortChart.append(make("rect", { x: left, y: y + 20, width: barWidth, height: 8, rx: 4, fill: "#263347" }));
    cohortChart.append(make("rect", { x: left, y: y + 20, width: freshnessWidth, height: 8, rx: 4, fill: "#8aa8ff" }));
    cohortChart.append(make("text", { x: left + barWidth + 9, y: y + 15, fill: "#71e0ba", "font-size": 11 }, percent(volumeRate)));
    cohortChart.append(make("text", { x: left + barWidth + 9, y: y + 28, fill: "#8aa8ff", "font-size": 11 }, percent(freshnessRate)));
  });
  cohortChart.setAttribute("viewBox", `0 0 ${chartWidth} ${Math.max(250, 27 + valid.length * rowHeight + 10)}`);
}

function renderCohort(cohort) {
  const row = document.createElement("tr");
  if (cohort.dataStatus !== "valid") {
    const labels = ["Launchpad", "Age window", "Capture", "Mints", "24h volume · median / mean / >0", "Last candle · median age / <24h", "With daily candles", "Median candles / mint", "Median volume / mint", "Median reserve", "Holders · median / mean / ≤1"];
    [cohort.launchpadName ?? cohort.launchpadId ?? "unknown", cohort.ageLabel ?? "unknown", "invalid", number(cohort.totalTokens), "unknown", "unknown", "unknown", "unknown", "unknown", "unknown", "unknown"].forEach((value, index) => {
      const td = cell(value);
      td.dataset.label = labels[index];
      row.append(td);
    });
    return row;
  }

  const ohlcv = cohort.ohlcvMetrics ?? {};
  const snapshot = cohort.snapshotSummary ?? {};
  const daily = cohort.dailyOhlcvMetrics ?? {};
  const windowLabel = "D" + cohort.horizonDays + " \u00b7 " + number(cohort.poolAgeHoursMin) + "\u2013" + number(cohort.poolAgeHoursMax) + "\u00a0h";
  const capture = (cohort.captureStatus === "sample" ? "sample" : "census") + (cohort.totalTokens < 30 ? " \u00b7 low\u00a0n" : "");
  const coverage = number(daily.mintsWithAnyCandle) + " / " + number(daily.mintHistorySampleSize);
  if (cohort.totalTokens < 30) row.classList.add("low-sample");
  const values = [
    cohort.launchpadName ?? cohort.launchpadId ?? "unknown",
    windowLabel,
    capture,
    number(cohort.totalTokens),
    dollars(snapshot.medianVolume24hUsd) + " / " + dollars(snapshot.meanVolume24hUsd) + "\n" + percent(snapshot.volume24hPositiveRate) + " >0",
    number(snapshot.medianLastCandleAgeHours) + "\u00a0h median\n" + percent(snapshot.lastCandleWithin24hRate) + " <24h",
    coverage,
    number(ohlcv.medianCandleRecordsPerToken),
    dollars(ohlcv.medianVolumeTotalUsd),
    dollars(snapshot.medianReserveUsd),
    number(snapshot.medianHolderCount) + " / " + number(snapshot.meanHolderCount) + "\n" + percent(snapshot.holdersAtMostOneRate) + " \u22641" + (snapshot.holderSampleSize !== cohort.totalTokens ? " (n=" + number(snapshot.holderSampleSize) + ")" : "")
  ];
  const fullValues = [
    values[0], values[1], values[2], values[3],
    dollars(snapshot.medianVolume24hUsd) + " / " + dollars(snapshot.meanVolume24hUsd) + " \u00b7 " + percent(snapshot.volume24hPositiveRate) + " >0 \u00b7 n=" + number(snapshot.volume24hSampleSize),
    number(snapshot.medianLastCandleAgeHours) + "\u00a0h median \u00b7 " + percent(snapshot.lastCandleWithin24hRate) + " <24h \u00b7 n=" + number(snapshot.lastCandleRecencySampleSize),
    number(daily.mintsWithAnyCandle) + " / " + number(daily.mintHistorySampleSize) + " mints with returned candles",
    number(ohlcv.medianCandleRecordsPerToken) + " \u00b7 n=" + number(ohlcv.candleSampleSize),
    dollars(ohlcv.medianVolumeTotalUsd) + " \u00b7 n=" + number(ohlcv.volumeSampleSize),
    dollars(snapshot.medianReserveUsd) + " \u00b7 n=" + number(snapshot.reserveSampleSize),
    number(snapshot.medianHolderCount) + " / " + number(snapshot.meanHolderCount) + " \u00b7 " + percent(snapshot.holdersAtMostOneRate) + " \u22641 \u00b7 n=" + number(snapshot.holderSampleSize)
  ];
  const labels = ["Launchpad", "Age window", "Capture", "Mints", "24h volume · median / mean / >0", "Last candle · median age / <24h", "With daily candles", "Median candles / mint", "Median volume / mint", "Median reserve", "Holders · median / mean / ≤1"];
  values.forEach((value, index) => {
    const td = cell(value);
    td.dataset.label = labels[index];
    td.title = fullValues[index];
    row.append(td);
  });
  return row;
}
function formatPrice(value) {
  return new Intl.NumberFormat("en-US", { maximumSignificantDigits: 4, useGrouping: false }).format(value);
}

function svgNode(tag, attributes, label) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  if (label !== undefined) element.textContent = label;
  return element;
}

function createMintChartPanel() {
  const panel = document.createElement("section");
  panel.className = "mint-chart";
  panel.hidden = true;
  const header = document.createElement("div");
  header.className = "mint-chart-heading";
  const title = document.createElement("h3");
  const poolLabel = document.createElement("label");
  poolLabel.textContent = "Pool series";
  const poolSelect = document.createElement("select");
  poolSelect.setAttribute("aria-label", "Select daily OHLCV pool series");
  poolLabel.append(poolSelect);
  header.append(title, poolLabel);
  const note = document.createElement("p");
  note.className = "mint-chart-note";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 920 380");
  svg.setAttribute("role", "img");
  const legend = document.createElement("div");
  legend.className = "mint-chart-legend";
  legend.textContent = "Log price axis. Wicks show daily high–low; candle bodies show open–close. Bars show reported USD volume.";
  panel.append(header, note, svg, legend);

  let currentItem = null;
  function draw() {
    svg.replaceChildren();
    const selected = poolSelect.value;
    const pool = selected === "mainPool" ? currentItem?.dailyOhlcv?.mainPool : currentItem?.dailyOhlcv?.earliestPool;
    const candles = pool?.candles ?? [];
    if (!candles.length) {
      title.textContent = currentItem ? `${currentItem.mint} · no daily candles` : "Daily OHLCV chart";
      note.textContent = "No daily candles were returned for this pool series.";
      svg.setAttribute("aria-label", "No daily OHLCV candles available");
      return;
    }

    const poolName = selected === "mainPool" ? "Main pool" : "Earliest base-token pool";
    title.textContent = `${currentItem.mint} · ${poolName} · n=${number(candles.length)}`;
    note.textContent = `${poolName} · ${pool.poolAddress} · ${new Date(candles[0].timestamp).toISOString().slice(0, 10)} to ${new Date(candles.at(-1).timestamp).toISOString().slice(0, 10)}. Dates without a returned candle are unknown.`;
    svg.setAttribute("aria-label", `Daily OHLC and USD volume for ${currentItem.mint}, ${poolName}`);

    const left = 88;
    const right = 888;
    const top = 28;
    const priceBottom = 235;
    const volumeTop = 276;
    const volumeBottom = 340;
    const plotWidth = right - left;
    const highs = candles.map(candle => candle.highUsd);
    const lows = candles.map(candle => candle.lowUsd);
    let minPrice = Math.min(...lows);
    let maxPrice = Math.max(...highs);
    if (minPrice === maxPrice) {
      const padding = Math.abs(maxPrice) * 0.05 || 0.000001;
      minPrice = Math.max(0, minPrice - padding);
      maxPrice += padding;
    }
    const logPriceAxis = candles.every(candle => candle.lowUsd > 0 && candle.openUsd > 0 && candle.highUsd > 0 && candle.closeUsd > 0);
    const priceFloor = logPriceAxis ? Math.log(minPrice) : minPrice;
    const priceCeiling = logPriceAxis ? Math.log(maxPrice) : maxPrice;
    const priceRange = priceCeiling - priceFloor || 1;
    const maxVolume = Math.max(...candles.map(candle => candle.volumeUsd), 0) || 1;
    const yPrice = value => priceBottom - (((logPriceAxis ? Math.log(value) : value) - priceFloor) / priceRange) * (priceBottom - top);
    const slotWidth = plotWidth / candles.length;
    const bodyWidth = Math.max(1, Math.min(12, slotWidth * 0.55));

    for (let tick = 0; tick <= 4; tick++) {
      const y = top + ((priceBottom - top) * tick) / 4;
      const scaleValue = priceCeiling - (priceRange * tick) / 4;
      const value = logPriceAxis ? Math.exp(scaleValue) : scaleValue;
      svg.append(svgNode("line", { x1: left, y1: y, x2: right, y2: y, class: "mint-gridline" }));
      svg.append(svgNode("text", { x: left - 9, y: y + 4, class: "mint-axis-label", "text-anchor": "end" }, formatPrice(value)));
    }
    svg.append(svgNode("text", { x: left, y: 17, class: "mint-axis-title" }, "Price (USD)"));
    svg.append(svgNode("text", { x: left, y: volumeTop - 9, class: "mint-axis-title" }, "Volume (USD)"));
    svg.append(svgNode("line", { x1: left, y1: priceBottom, x2: right, y2: priceBottom, class: "mint-axis-line" }));
    svg.append(svgNode("line", { x1: left, y1: volumeBottom, x2: right, y2: volumeBottom, class: "mint-axis-line" }));
    svg.append(svgNode("text", { x: left - 9, y: volumeTop + 5, class: "mint-axis-label", "text-anchor": "end" }, dollars(maxVolume)));
    svg.append(svgNode("text", { x: left - 9, y: volumeBottom + 4, class: "mint-axis-label", "text-anchor": "end" }, "$0"));

    candles.forEach((candle, index) => {
      const x = left + slotWidth * (index + 0.5);
      const colorClass = candle.closeUsd >= candle.openUsd ? "mint-up" : "mint-down";
      const group = svgNode("g", { class: colorClass });
      group.append(svgNode("line", { x1: x, y1: yPrice(candle.highUsd), x2: x, y2: yPrice(candle.lowUsd), class: "mint-wick" }));
      const bodyTop = Math.min(yPrice(candle.openUsd), yPrice(candle.closeUsd));
      const bodyHeight = Math.max(1, Math.abs(yPrice(candle.openUsd) - yPrice(candle.closeUsd)));
      group.append(svgNode("rect", { x: x - bodyWidth / 2, y: bodyTop, width: bodyWidth, height: bodyHeight, class: "mint-body" }));
      const volumeHeight = Math.max(1, (candle.volumeUsd / maxVolume) * (volumeBottom - volumeTop));
      group.append(svgNode("rect", { x: x - bodyWidth / 2, y: volumeBottom - volumeHeight, width: bodyWidth, height: volumeHeight, class: "mint-volume-bar" }));
      group.append(svgNode("title", {}, `${new Date(candle.timestamp).toISOString().slice(0, 10)} · O ${formatPrice(candle.openUsd)} · H ${formatPrice(candle.highUsd)} · L ${formatPrice(candle.lowUsd)} · C ${formatPrice(candle.closeUsd)} · volume ${dollars(candle.volumeUsd)}`));
      svg.append(group);
    });
    svg.append(svgNode("text", { x: left, y: 365, class: "mint-axis-label" }, new Date(candles[0].timestamp).toISOString().slice(0, 10)));
    svg.append(svgNode("text", { x: right, y: 365, class: "mint-axis-label", "text-anchor": "end" }, new Date(candles.at(-1).timestamp).toISOString().slice(0, 10)));
  }

  poolSelect.addEventListener("change", draw);
  return {
    element: panel,
    show(item) {
      currentItem = item;
      poolSelect.replaceChildren();
      const series = [
        ["earliestPool", "Earliest base-token pool", item.dailyOhlcv?.earliestPool],
        ["mainPool", "Main pool", item.dailyOhlcv?.mainPool]
      ].filter(([, , pool]) => pool?.candles?.length);
      for (const [value, label] of series) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = `${label} (${number(item.dailyOhlcv[value]?.candles.length)} candles)`;
        poolSelect.append(option);
      }
      poolSelect.value = "earliestPool";
      panel.hidden = false;
      draw();
      panel.scrollIntoView({ block: "nearest" });
    }
  };
}

function makeEvidenceTable(cohort) {
  const wrapper = document.createElement("div");
  wrapper.className = "evidence-scroll";
  wrapper.id = "mint-evidence-table";
  const chartPanel = createMintChartPanel();
  const table = document.createElement("table");
  const head = document.createElement("thead");
  const header = document.createElement("tr");
  ["Solana mint · explorer", "Mint chart", "Earliest base-token pool · explorer", "Migration evidence", "Daily OHLCV summary", "Current snapshot"].forEach(label => {
    const th = document.createElement("th");
    th.textContent = label;
    header.append(th);
  });
  head.append(header);
  const body = document.createElement("tbody");
  const dataRows = [];

  for (const item of cohort.rows ?? []) {
    const origin = item.originEvidence;
    const migration = item.migrationEvidence ?? {};
    const ohlcv = item.ohlcv ?? {};
    const current = item.currentSnapshot ?? {};
    const row = document.createElement("tr");
    row.dataset.mint = item.mint.toLowerCase();
    row.dataset.recency = Number.isFinite(ohlcv.lastCandleAgeHours) ? String(ohlcv.lastCandleAgeHours) : "";
    row.dataset.volume = Number.isFinite(current.volume24hUsd) ? String(current.volume24hUsd) : "";
    row.dataset.search = [item.mint, origin?.poolAddress, origin?.dex, migration.destinationPoolAddress].filter(Boolean).join(" ").toLowerCase();

    const mintCell = cell();
    mintCell.append(addressLink(item.mint, "token"));
    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "copy-button";
    copyButton.textContent = "Copy mint";
    copyButton.setAttribute("aria-label", "Copy Solana mint address");
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(item.mint);
        copyButton.textContent = "Copied";
        setTimeout(() => { copyButton.textContent = "Copy mint"; }, 1200);
      } catch {
        copyButton.textContent = "Copy unavailable";
        setTimeout(() => { copyButton.textContent = "Copy mint"; }, 1800);
      }
    });
    mintCell.append(document.createElement("br"), copyButton);
    row.append(mintCell);

    const chartCell = cell();
    const chartButton = document.createElement("button");
    chartButton.type = "button";
    chartButton.className = "chart-button";
    chartButton.textContent = "View OHLCV";
    chartButton.setAttribute("aria-label", `View daily OHLCV chart for ${item.mint}`);
    chartButton.disabled = !item.dailyOhlcv?.earliestPool?.candles?.length;
    chartButton.addEventListener("click", () => chartPanel.show(item));
    chartCell.append(chartButton);
    row.append(chartCell);

    const originCell = cell();
    if (origin) {
      originCell.append(addressLink(origin.poolAddress, "account"));
      originCell.append(document.createElement("br"), document.createTextNode(origin.dex + " · Created " + instant(origin.poolCreatedAt) + " · Observed base pools: " + number(origin.observedBasePoolCount)));
    } else {
      originCell.textContent = "unknown origin evidence";
    }
    row.append(originCell);
    const migrationCell = cell();
    migrationCell.append(document.createTextNode("Graduated: " + (migration.graduationComplete === null ? "unknown" : migration.graduationComplete ? "yes" : "no")));
    migrationCell.append(document.createElement("br"), document.createTextNode("Destination: "));
    migrationCell.append(migration.destinationPoolAddress ? addressLink(migration.destinationPoolAddress, "account") : document.createTextNode("unknown"));
    migrationCell.append(document.createElement("br"), document.createTextNode("Completed: " + instant(migration.completedAt)));
    row.append(migrationCell);
    row.append(cell([
      `${ohlcv.status === "observed" ? number(ohlcv.candleCount) : ohlcv.status === "no_records" ? "0" : "unknown"} candle records`,
      `${instant(ohlcv.windowStartAt)} → ${instant(ohlcv.windowEndAt)}`,
      `Last candle age: ${Number.isFinite(ohlcv.lastCandleAgeHours) ? `${number(ohlcv.lastCandleAgeHours)} h` : "unknown"}`,
      `Reported total: ${dollars(ohlcv.volumeTotalUsd)}`
    ].join("\n")));
    row.append(cell([
      `Observed: ${instant(current.observedAt)}`,
      `Reserve: ${dollars(current.reserveUsd)}`,
      `Holders: ${number(current.holderCount)}`,
      `24h origin-pool volume: ${dollars(current.volume24hUsd)}`
    ].join("\n")));
    dataRows.push(row);
    body.append(row);
  }

  const controls = document.createElement("div");
  controls.className = "evidence-controls";
  const searchLabel = document.createElement("label");
  searchLabel.textContent = "Find a mint or pool address";
  const search = document.createElement("input");
  search.type = "search";
  search.placeholder = "Paste a Solana address";
  search.setAttribute("aria-label", "Find a mint or pool address");
  searchLabel.append(search);
  const sortLabel = document.createElement("label");
  sortLabel.textContent = "Sort evidence";
  const sort = document.createElement("select");
  sort.setAttribute("aria-label", "Sort mint evidence");
  [["source", "Snapshot order"], ["mint", "Mint address A–Z"], ["recency", "Freshest candle first"], ["volume", "Highest 24h volume first"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    sort.append(option);
  });
  sortLabel.append(sort);
  let savedSort = "source";
  try {
    const candidate = window.localStorage.getItem("cohortLensEvidenceSort");
    if (["source", "mint", "recency", "volume"].includes(candidate)) savedSort = candidate;
  } catch {}
  sort.value = savedSort;
  const resultCount = document.createElement("small");
  resultCount.className = "evidence-result-count";
  const updateRows = () => {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    for (const row of dataRows) {
      row.hidden = query.length > 0 && !row.dataset.search.includes(query);
      if (!row.hidden) visible++;
    }
    resultCount.textContent = number(visible) + " of " + number(dataRows.length) + " mints shown";
  };
  search.addEventListener("input", updateRows);
  const applySort = () => {
    const sorted = [...dataRows];
    if (sort.value === "mint") sorted.sort((a, b) => a.dataset.mint.localeCompare(b.dataset.mint));
    if (sort.value === "recency") sorted.sort((a, b) => (Number(a.dataset.recency) || Infinity) - (Number(b.dataset.recency) || Infinity));
    if (sort.value === "volume") sorted.sort((a, b) => (Number(b.dataset.volume) || -Infinity) - (Number(a.dataset.volume) || -Infinity));
    body.replaceChildren(...sorted);
  };
  sort.addEventListener("change", () => {
    try { window.localStorage.setItem("cohortLensEvidenceSort", sort.value); } catch {}
    applySort();
  });
  updateRows();
  applySort();
  controls.append(searchLabel, sortLabel, resultCount);
  table.append(head, body);
  wrapper.append(controls, chartPanel.element, table);
  return wrapper;
}

function renderEvidence(cohort) {
  const detailsRow = document.createElement("details");
  detailsRow.className = "cohort-detail";
  const summary = document.createElement("summary");
  const sampleText = cohort.captureStatus === "sample" ? " · bounded sample" : " · reported complete census";
  summary.textContent = `${cohort.launchpadName ?? cohort.launchpadId} · D${cohort.horizonDays}${sampleText}`;
  detailsRow.append(summary);

  const note = document.createElement("p");
  note.className = "capture-note";
  note.textContent = cohort.captureNote ?? "No capture notes provided.";
  detailsRow.append(note);

  if (cohort.dataStatus !== "valid") {
    const error = document.createElement("p");
    error.className = "validation-error";
    error.textContent = (cohort.validationErrors ?? ["Cohort data failed validation."]).join("; ");
    detailsRow.append(error);
  } else {
    detailsRow.addEventListener("toggle", () => {
      if (detailsRow.open && detailsRow.dataset.loaded !== "true") {
        detailsRow.append(makeEvidenceTable(cohort));
        detailsRow.dataset.loaded = "true";
      }
    });
  }
  return detailsRow;
}

async function load() {
  try {
    const [healthResponse, cohortResponse] = await Promise.all([fetch("/api/health"), fetch("/api/cohorts")]);
    if (!healthResponse.ok || !cohortResponse.ok) throw new Error("local API unavailable");
    const status = await healthResponse.json();
    const manifest = await cohortResponse.json();
    const cohorts = Array.isArray(manifest.cohorts) ? manifest.cohorts : [];
    const mintCount = cohorts.reduce((total, cohort) => total + (Number.isFinite(cohort.totalTokens) ? cohort.totalTokens : 0), 0);

    health.textContent = status.offlineOnly ? "Offline snapshot · no live API calls" : "Snapshot status unknown";
    updated.textContent = manifest.generatedAt ? instant(manifest.generatedAt) : "unknown";
    const sourceFile = typeof manifest.sourceSnapshotFile === "string"
      ? manifest.sourceSnapshotFile.split(/[\\/]/).pop()
      : null;
    const sourceVersion = sourceFile && /-v2(?:\.json)?$/i.test(sourceFile)
      ? "v2"
      : sourceFile && /-v1(?:\.json)?$/i.test(sourceFile)
        ? "v1"
        : "unknown version";
    snapshotVersion.textContent = sourceFile ? `${sourceVersion} · ${sourceFile}` : sourceVersion;
    const originCandleCount = cohorts.reduce((total, cohort) => total + Number(cohort.dailyOhlcvMetrics?.totalCandleDays ?? 0), 0);
    const mainCandleCount = cohorts.reduce((total, cohort) => total + Number(cohort.dailyOhlcvMetrics?.mainPoolCandleDays ?? 0), 0);
    const totalCandleCount = originCandleCount + mainCandleCount;
    candleCount.textContent = `${number(totalCandleCount)} (${number(originCandleCount)} origin + ${number(mainCandleCount)} main)`;
    count.textContent = `${number(cohorts.length)} cohorts · ${number(mintCount)} mints`;
    rows.replaceChildren(...cohorts.map(renderCohort));
    renderSignals(cohorts);
    renderConclusions(cohorts);
    renderSoWhat(cohorts);
    renderChart(cohorts);
    details.replaceChildren(...cohorts.map(renderEvidence));
    if (location.hash === "#evidence") {
      const firstEvidence = details.querySelector("details");
      if (firstEvidence) {
        firstEvidence.open = true;
        firstEvidence.scrollIntoView();
      }
    }

    const sampleNotes = cohorts.filter(cohort => cohort.captureStatus === "sample").map(cohort => cohort.captureNote).filter(Boolean);
    const limits = [
      manifest.snapshotStatus === "verified" ? "Snapshot metadata is present, but cohort completeness differs by launchpad and age." : "The bundled snapshot is not marked verified.",
      ...sampleNotes,
      "Daily OHLCV candles are available for each earliest base-token pool and for a separate main-pool series where captured. A missing date is unknown, not proof of zero activity; no active-day or retention rate is inferred.",
      "Last-candle recency is a timestamp freshness measure, not active days or retention.",
      "A zero median 24-hour volume can coexist with positive values; mean and positive share are shown. Reserve is pool liquidity, not token valuation.",
      "The D30 LaunchLab comparison has only 7 mints, so its median is unstable."
    ];
    noticeText.textContent = limits.join(" ");
    notice.hidden = false;
  } catch {
    health.textContent = "Local snapshot API unavailable";
    noticeText.textContent = "Start the local app to load the bundled offline snapshot.";
    notice.hidden = false;
  }
}

load();
