import { createReadStream, readFileSync, realpathSync } from "node:fs";
import { createServer } from "node:http";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { summarizeManifest } from "./src/metrics.mjs";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC = realpathSync(join(ROOT, "public"));
const COHORT = join(ROOT, "data", "cohorts.json");
const HOST = process.env.HOST ?? "127.0.0.1";
const requestedPort = Number(process.env.PORT ?? 4173);
const PORT = Number.isInteger(requestedPort) && requestedPort >= 1 && requestedPort <= 65535 ? requestedPort : 4173;
const CSP = "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

function json(res, status, value) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "content-security-policy": CSP
  });
  res.end(JSON.stringify(value));
}

function staticFile(path, res) {
  let file;
  try {
    file = path === "/" ? "index.html" : decodeURIComponent(path).replace(/^[/\\]+/, "");
  } catch {
    return json(res, 400, { error: "Invalid path" });
  }

  let actual;
  try {
    actual = path === "/METHODOLOGY.md"
      ? realpathSync(join(ROOT, "METHODOLOGY.md"))
      : realpathSync(resolve(PUBLIC, file));
  } catch {
    return json(res, 404, { error: "Not found" });
  }
  const fromPublic = relative(PUBLIC, actual);
  if (path !== "/METHODOLOGY.md" && (fromPublic === ".." || fromPublic.startsWith(".." + sep) || isAbsolute(fromPublic))) {
    return json(res, 404, { error: "Not found" });
  }

  const type = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".md": "text/markdown; charset=utf-8"
  }[extname(actual)] ?? "application/octet-stream";
  res.writeHead(200, {
    "content-type": type,
    "x-content-type-options": "nosniff",
    "content-security-policy": CSP,
    "cache-control": "no-store"
  });
  createReadStream(actual).on("error", () => res.destroy()).pipe(res);
}

createServer((req, res) => {
  if (req.method !== "GET") return json(res, 405, { error: "Only GET is supported" });

  let url;
  try {
    url = new URL(req.url ?? "/", "http://localhost");
  } catch {
    return json(res, 400, { error: "Invalid request URL" });
  }

  if (url.pathname === "/api/health") {
    try {
      const manifest = JSON.parse(readFileSync(COHORT, "utf8").replace(/^\uFEFF/, ""));
      return json(res, 200, {
        ok: true,
        offlineOnly: true,
        readOnly: true,
        snapshotStatus: manifest.snapshotStatus ?? "unknown",
        generatedAt: manifest.generatedAt ?? null
      });
    } catch {
      return json(res, 200, { ok: true, offlineOnly: true, readOnly: true, snapshotStatus: "unavailable" });
    }
  }

  if (url.pathname === "/api/cohorts") {
    try {
      const raw = readFileSync(COHORT, "utf8").replace(/^\uFEFF/, "");
      const manifest = JSON.parse(raw);
      return json(res, 200, summarizeManifest(manifest));
    } catch {
      return json(res, 500, { error: "Cohort manifest unavailable" });
    }
  }

  if (url.pathname.startsWith("/api/")) return json(res, 404, { error: "Unknown API route" });
  return staticFile(url.pathname, res);
}).listen(PORT, HOST, () => {
  process.stdout.write(`Solana Launchpad Cohort Lens on http://${HOST}:${PORT} (offline snapshot)\n`);
});
