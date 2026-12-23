// Serves the production build in out/ the way a static host would, gzip included.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".txt": "text/plain", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".otf": "font/otf", ".woff2": "font/woff2", ".mp4": "video/mp4" };
export function serve(port, root = "out") {
  const s = createServer(async (q, r) => {
    let f = join(root, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))), code = 200;
    try { if ((await stat(f)).isDirectory()) f = join(f, "index.html"); await stat(f); } catch { try { await stat(f + ".html"); f += ".html"; } catch { f = join(root, "404.html"); code = 404; } }
    let body = await readFile(f); const type = TYPES[extname(f).toLowerCase()] ?? "application/octet-stream", h = { "content-type": type, "cache-control": "max-age=60" };
    if (/text|json|svg/.test(type)) { body = gzipSync(body); h["content-encoding"] = "gzip"; }
    r.writeHead(code, h).end(body);
  });
  return new Promise((ok) => s.listen(port, () => ok(s)));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const port = Number(process.env.PORT ?? 4173); await serve(port); console.log(`Production build: http://localhost:${port}`); }
