// The shop's products, read from the pre-rendered product pages (site/shop/<handle>/index.html):
// name, price (€ on the site), colour, sizes, description and photos. Used by the build (bag name → product
// handle for the checkout), the Shopify CSV and the store check.
import fs from "node:fs";
import path from "node:path";

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#x2F;/g, "/");
const text = (html) => {
  const out = [];
  for (const s of html.slice(html.indexOf("<body")).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "\n").split("\n")) {
    const t = decode(s.trim());
    if (t && t !== out[out.length - 1]) out.push(t); // each breakpoint repeats the text: keep one
  }
  return out;
};

export function readProducts(site) {
  const dir = path.join(site, "shop");
  const list = [];
  for (const handle of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, handle, "index.html");
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, "utf8");
    const t = text(html);
    const name = decode(/<title>([^<]*?) — /.exec(html)[1]);
    const at = t.indexOf(name);
    const price = Number((t.slice(at).find((s) => /^€\d+$/.test(s)) || "").slice(1));
    const desc = t[t.indexOf("€" + price, at) + 1] || "";
    const colour = t[t.indexOf("Colour", at) + 1] || "";
    const sizes = t.indexOf("Pick a size first") > 0 ? t.slice(t.indexOf("Pick a size first") + 1, t.indexOf("Add to bag")) : [];
    // photos: the product's own images (alt starts with its name), largest stored file of each
    const photos = new Map();
    for (const [img] of html.matchAll(/<img [^>]*>/g)) {
      const alt = decode(/alt="([^"]*)"/.exec(img)?.[1] || "");
      if (!alt.toLowerCase().startsWith(name.toLowerCase())) continue;
      const cands = [...(/srcset="([^"]*)"/.exec(img)?.[1] || "").split(",").map((s) => s.trim().split(" ")), [/src="([^"]*)"/.exec(img)?.[1], "0w"]]
        .filter(([u]) => u && !u.includes("?") && fs.existsSync(path.join(site, decodeURIComponent(u))))
        .sort((a, b) => parseInt(b[1]) - parseInt(a[1]));
      if (!cands.length) continue;
      const key = cands[0][0].replace(/__\w+(\.\w+)$/, "$1");
      if (!photos.has(key)) photos.set(key, { src: cands[0][0], alt });
    }
    list.push({ handle, name, price, desc, colour, sizes, photos: [...photos.values()] });
  }
  return list;
}
