// Local server for trying the page without installing anything: node tools/serve.js
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json" };

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    const file = normalize(join(ROOT, pathname === "/" ? "index.html" : decodeURIComponent(pathname)));
    const type = TYPES[extname(file)];
    if (!file.startsWith(ROOT) || `${sep}${relative(ROOT, file)}`.includes(`${sep}.`) || !type) throw new Error("not served");
    const body = await readFile(file);
    response.writeHead(200, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
