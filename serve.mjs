// Мини-сервер для просмотра сайта на своём компьютере: node serve.mjs  (порт 8080, или PORT=...)
// Повторяет правила Caddy на сервере: try_files {path} {path}.html — поэтому /oferta открывает oferta.html.
// Отдаёт только файлы сайта (html, css, svg, txt, png, woff2, ico), служебные файлы репозитория не отдаёт.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 8080;

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

function resolveFile(urlPath) {
  let clean;
  try {
    clean = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  const base = path.join(root, path.normalize(clean).replace(/^([/\\])+/, ""));
  if (!base.startsWith(root)) return null;
  const candidates = clean.endsWith("/") ? [path.join(base, "index.html")] : [base, base + ".html"];
  for (const file of candidates) {
    if (types[path.extname(file)] && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return null;
}

http
  .createServer((req, res) => {
    const file = resolveFile(req.url);
    if (!file) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file)], "Cache-Control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, () => console.log(`Сайт: http://localhost:${port}/  (Ctrl+C — остановить)`));
