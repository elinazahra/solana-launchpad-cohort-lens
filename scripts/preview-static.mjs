import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = join(ROOT, "dist");
const BASE_PATH = "/solana-launchpad-cohort-lens";
const PORT = Number(process.env.PORT ?? 4175);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8"
};

createServer(async (req, res) => {
  if (req.method !== "GET") {
    res.writeHead(405, { "content-type": "application/json; charset=utf-8" }).end(JSON.stringify({ error: "Only GET is supported" }));
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (pathname === BASE_PATH) {
    res.writeHead(308, { location: `${BASE_PATH}/` }).end();
    return;
  }
  if (pathname.startsWith(`${BASE_PATH}/`)) pathname = pathname.slice(BASE_PATH.length);
  const file = resolve(DIST, `.${pathname === "/" ? "/index.html" : pathname}`);
  if (file !== DIST && !file.startsWith(`${DIST}${sep}`)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      "content-type": types[extname(file)] ?? "application/octet-stream",
      "x-content-type-options": "nosniff",
      "cache-control": "no-store"
    }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(PORT, "127.0.0.1", () => {
  process.stdout.write(`Static preview at http://127.0.0.1:${PORT}${BASE_PATH}/\n`);
});
