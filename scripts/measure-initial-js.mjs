import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const html = fs.readFileSync(".next/server/app/index.html", "utf8");
const urls = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"' )\\]+\.js/g)].map((m) => m[0]))];
let raw = 0;
let gz = 0;
for (const u of urls) {
  const p = path.join(".next", u.replace(/^\/_next\//, ""));
  if (fs.existsSync(p)) {
    const b = fs.readFileSync(p);
    raw += b.length;
    gz += zlib.gzipSync(b, { level: 9 }).length;
  }
}
console.log(`INITIAL_JS chunks=${urls.length} raw=${(raw / 1024).toFixed(1)}KB gzip=${(gz / 1024).toFixed(1)}KB`);
