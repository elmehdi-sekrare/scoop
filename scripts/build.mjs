// Build:  node scripts/build.mjs  →  dist/  (Cloudflare Workers static assets, see wrangler.toml)
//
// site/ is the finished static site: pre-rendered pages (index.html, <route>/index.html, 404.html) and
// everything they load: /static (scripts, styles, images, data), /fonts, sw.js. The build copies it to
// dist/, writes the checkout script dist/shopify.js (scripts/shopify-browser.js + the store settings from .env or
// the Cloudflare build variables + the product list from the pages), adds the host files (_headers, robots.txt) and
// checks that every local file a page or a script points to is really there, so a broken link never gets deployed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shopifyEnv, API_VERSION, COUNTRY, PREFIX } from "./shopify.mjs";
import { readProducts } from "./products.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "site");
const OUT = path.join(ROOT, "dist");
const TEXT = /\.(html|m?js|css|json|svg|xml|txt)$/i;

const env = shopifyEnv(ROOT);
// on Cloudflare a build without the store would deploy a shop that can't sell: stop, the last good deploy stays online
if (!env && process.env.WORKERS_CI) throw new Error("Set SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_TOKEN (Cloudflare → Settings → Build → Variables and secrets)");
const products = readProducts(SRC);
const shop = env && { domain: env.domain, token: env.token, version: API_VERSION, country: COUNTRY, prefix: PREFIX,
  products: Object.fromEntries(products.map((p) => [p.name.toLowerCase(), p.handle])) };

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, { recursive: true });
const browser = fs.readFileSync(path.join(ROOT, "scripts", "shopify-browser.js"), "utf8");
fs.writeFileSync(path.join(OUT, "shopify.js"), browser.replace("__SCOOP_SHOP__", JSON.stringify(shop)));

fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");
fs.writeFileSync(path.join(OUT, "_headers"), [
  "/*", "  X-Robots-Tag: noindex, nofollow", "  X-Content-Type-Options: nosniff", "  Referrer-Policy: strict-origin-when-cross-origin", "",
  "/sw.js", "  Cache-Control: no-cache", "  Content-Type: text/javascript; charset=utf-8", "",
  "/shopify.js", "  Cache-Control: no-cache", "",
  "/static/*", "  Cache-Control: public, max-age=31536000, immutable", "  Access-Control-Allow-Origin: *", "",
  "/fonts/*", "  Cache-Control: public, max-age=31536000, immutable", "  Access-Control-Allow-Origin: *", "",
].join("\n"));

// ---------- check: local files referenced by pages, scripts and styles ----------
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else files.push(p); } };
walk(OUT);
const asset = ["static", "fonts", "media"].filter((f) => fs.existsSync(path.join(SRC, f)));
// "/static/…", '/fonts/…', `/static/…`, url(/fonts/…) and srcset entries; a path with ?query is mapped by sw.js
const REF = new RegExp(`(?<=["'\`(,\\s])/(?:${asset.join("|")})/[^"'\`)\\s?#,\\\\]*`, "g");
const missing = new Map();
let checked = 0;
for (const f of files.filter((f) => TEXT.test(f))) {
  const text = fs.readFileSync(f, "utf8");
  for (const m of text.matchAll(REF)) {
    const ref = m[0];
    if (text[m.index + ref.length] === "?" || ref.includes("${")) continue; // ?query: sw.js maps it · ${…}: built at runtime
    let local;
    try { local = decodeURIComponent(ref); } catch { local = ref; }
    if (local.endsWith("/") || (fs.existsSync(path.join(OUT, local)) && fs.statSync(path.join(OUT, local)).isDirectory())) continue;
    checked++;
    if (!fs.existsSync(path.join(OUT, local))) missing.set(local, path.relative(OUT, f));
  }
}
if (missing.size) throw new Error(`${missing.size} referenced files are missing:\n  ` + [...missing].slice(0, 20).map(([m, f]) => `${m}  (in ${f})`).join("\n  "));
const pages = files.filter((f) => f.endsWith(".html")).length;
console.log(`dist/: ${pages} pages, ${files.length - pages} files, ${checked} local references checked, none missing · checkout: ${shop ? `Shopify (${shop.domain}), ${products.length} products` : "not connected (no .env)"}`);
