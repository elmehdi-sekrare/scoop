// Shopify product CSV:  node scripts/shopify-csv.mjs   (SITE_URL=https://… if the site lives somewhere else)
//
// Writes shopify-products.csv (Shopify's product import format) for the 42 product pages: option Size, the colour
// in the description and tags, 3 photos each. The store sells in MAD: site price (€) × RATE.
// Images are the live site's own files: deploy first, then import.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PREFIX, OPTIONS, RATE } from "./shopify.mjs";
import { readProducts } from "./products.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");
const SITE_URL = (process.env.SITE_URL || "https://scoop.elmehdii.workers.dev").replace(/\/$/, "");

const VENDOR = "Scoop by El Mehdi";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SHOES = /flat|pump|loafer|boot|slingback|derby|mule|sandal|chelsea/i;
const typeOf = (p) => SHOES.test(p.name) ? "Shoes" : /trousers|skirt/i.test(p.name) ? "Trousers & skirts" : /jacket|blazer|overshirt|bomber|cardigan/i.test(p.name) ? "Jackets" : "Tops & knitwear";

const HEAD = ["Handle", "Title", "Body (HTML)", "Vendor", "Product Category", "Type", "Tags", "Published",
  "Option1 Name", "Option1 Value", "Option2 Name", "Option2 Value", "Option3 Name", "Option3 Value",
  "Variant SKU", "Variant Grams", "Variant Inventory Tracker", "Variant Inventory Qty", "Variant Inventory Policy",
  "Variant Fulfillment Service", "Variant Price", "Variant Compare At Price", "Variant Requires Shipping", "Variant Taxable",
  "Variant Barcode", "Image Src", "Image Position", "Image Alt Text", "Gift Card", "SEO Title", "SEO Description",
  "Variant Image", "Variant Weight Unit", "Cost per item", "Status"];
const rows = [];
const list = readProducts(SITE);
list.forEach((p, k) => {
  const body = `<p>${esc(p.desc)}</p><p>Colour: ${esc(p.colour)}</p><p>Free delivery over ${200 * RATE} MAD, thirty days to change your mind.</p>`;
  const price = (p.price * RATE).toFixed(2);
  const n = Math.max(p.sizes.length, p.photos.length);
  for (let i = 0; i < n; i++) {
    const r = Object.fromEntries(HEAD.map((h) => [h, ""]));
    r.Handle = PREFIX + p.handle;
    if (i === 0) Object.assign(r, {
      Title: p.name, "Body (HTML)": body, Vendor: VENDOR, Type: typeOf(p), Tags: [typeOf(p), p.colour].join(", "), Published: "TRUE",
      "Option1 Name": OPTIONS.size, "Gift Card": "FALSE", "SEO Title": `${p.name} · ${VENDOR}`, "SEO Description": p.desc, Status: "active",
    });
    const s = p.sizes[i];
    if (s) Object.assign(r, {
      "Option1 Value": s, "Variant SKU": `SCP-${String(k + 1).padStart(3, "0")}-${s}`, "Variant Grams": SHOES.test(p.name) ? "700" : "500",
      "Variant Inventory Tracker": "shopify", "Variant Inventory Qty": "20", "Variant Inventory Policy": "deny", "Variant Fulfillment Service": "manual",
      "Variant Price": price, "Variant Requires Shipping": "TRUE", "Variant Taxable": "TRUE", "Variant Image": SITE_URL + p.photos[0].src, "Variant Weight Unit": "g",
    });
    const img = p.photos[i];
    if (img) Object.assign(r, { "Image Src": SITE_URL + img.src, "Image Position": String(i + 1), "Image Alt Text": img.alt });
    rows.push(r);
  }
});

const cell = (s) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
fs.writeFileSync(path.join(ROOT, "shopify-products.csv"), [HEAD, ...rows.map((r) => HEAD.map((h) => r[h]))].map((r) => r.map(cell).join(",")).join("\n") + "\n");
console.log(`shopify-products.csv: ${list.length} products, ${list.reduce((n, p) => n + p.sizes.length, 0)} variants, ${list.reduce((n, p) => n + p.photos.length, 0)} photos · prices € × ${RATE} = MAD · photos on ${SITE_URL}`);
