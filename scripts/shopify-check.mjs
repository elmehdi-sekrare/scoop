// Store check:  node scripts/shopify-check.mjs   (after importing shopify-products.csv)
// For every product page, asks the store (Storefront API, the same token the site uses) for the product and checks
// that each size has a variant at the expected MAD price. Exit code 1 if anything is missing.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shopifyEnv, storefront, COUNTRY, PREFIX, OPTIONS, RATE } from "./shopify.mjs";
import { readProducts } from "./products.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = shopifyEnv(ROOT);
if (!env) throw new Error("Set SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_TOKEN (in .env)");
const Q = `query P($h: String!, $country: CountryCode) @inContext(country: $country) { product(handle: $h) { variants(first: 100) { nodes { availableForSale price { amount currencyCode } selectedOptions { name value } } } } }`;

const problems = [];
let ok = 0;
for (const p of readProducts(path.join(ROOT, "site"))) {
  const { product } = await storefront(env, Q, { h: PREFIX + p.handle, country: COUNTRY });
  if (!product) { problems.push(`${PREFIX + p.handle}: not in the store (imported? active on the Headless / Online Store channel?)`); continue; }
  for (const s of p.sizes) {
    const v = product.variants.nodes.find((v) => v.selectedOptions.some((o) => o.name === OPTIONS.size && o.value === s));
    if (!v) { problems.push(`${p.handle}: no size ${s}`); continue; }
    if (Number(v.price.amount) !== p.price * RATE) problems.push(`${p.handle} ${s}: store ${v.price.amount} ${v.price.currencyCode}, expected ${p.price * RATE} MAD`);
    if (!v.availableForSale) problems.push(`${p.handle} ${s}: not for sale in ${COUNTRY}`);
    else ok++;
  }
}
console.log(`${env.domain}: ${ok} variants ready`);
if (problems.length) { console.error(problems.slice(0, 40).join("\n")); process.exitCode = 1; }
