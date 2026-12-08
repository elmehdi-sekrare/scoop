<div align="center">

# Scoop by El Mehdi<sup>●</sup>

### A playful fashion store in gelato colours: 42 pieces, shuffled looks, a bag and Shopify checkout

Clothes and shoes in gelato flavours. Shuffle a whole outfit in Pistachio, Strawberry, Lemon or Blueberry on the
home page, walk through four complete looks, pick a size and fill the bag, then check out through Shopify.
Fully responsive, animated, served as static files on Cloudflare.

[![Live demo](https://img.shields.io/badge/Live_demo-scoop.elmehdii.workers.dev-111111?style=for-the-badge&logo=cloudflare&logoColor=white)](https://scoop.elmehdii.workers.dev)

![Cloudflare](https://img.shields.io/badge/Deployed_on-Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Shopify](https://img.shields.io/badge/Checkout-Shopify_Storefront_API-7AB55C?style=flat-square&logo=shopify&logoColor=white)
![React](https://img.shields.io/badge/React-pre--rendered-61DAFB?style=flat-square&logo=react&logoColor=black)
![Node](https://img.shields.io/badge/Node-20+-339933?style=flat-square&logo=node.js&logoColor=white)
![Responsive](https://img.shields.io/badge/Responsive-desktop_·_tablet_·_phone-111111?style=flat-square)

<br>

<a href="https://scoop.elmehdii.workers.dev"><img src="docs/hero.gif" alt="Scoop home page: the s c o o p intro, then the Pistachio look being shuffled piece by piece" width="100%"></a>

</div>

<br>

## ✦ Highlights

- **Shuffle the look**: the home page dresses a whole outfit (top, outerwear, trousers or skirt, shoes) in one flavour, with a Women / Men switch, the price of the full look and "Add the look" to put every piece in the bag at once.
- **42 products in five flavours**: jackets, knitwear, shirts, trousers, skirts and shoes, each with its own page, colour, sizes, description and photos.
- **Four looks**: a fitting-room page that scrolls through four complete outfits, one per flavour.
- **New in + search**: this week's drop on swinging hangers, and a search across the whole catalogue.
- **Bag**: pick a size and add to bag from any product page; it is kept in the browser between visits.
- **Shopify checkout**: "Checkout" finds each item's Shopify variant (product + size), creates a cart with the Storefront API and opens Shopify's secure checkout. A missing size or a sold-out item gets a clear message instead.
- **Product CSV**: `npm run csv` writes the catalogue as a Shopify import file (42 products, 227 variants, 126 photos).
- **My details**: the brand reads **Scoop by El Mehdi**, with my email, address in Mohammedia, LinkedIn / GitHub / portfolio links, the Built by El Mehdi badge and a footer credit.

<br>

## ✦ Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/desktop-home.webp" alt="Home: the Pistachio look with Shuffle, Women / Men and Add the look"><p align="center"><b>Home</b>: shuffle a whole look</p></td>
    <td width="50%"><img src="docs/desktop-shop.webp" alt="Shop: The whole freezer, knitwear in a gelato counter"><p align="center"><b>Shop</b>: the whole freezer</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/desktop-shop-corduroy-jacket.webp" alt="Product page: Corduroy jacket, sizes XS to XL"><p align="center"><b>Product</b>: sizes, add to bag</p></td>
    <td width="50%"><img src="docs/desktop-looks.webp" alt="Looks: Four flavours, four looks"><p align="center"><b>Looks</b>: four flavours, four looks</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/desktop-new-in.webp" alt="New in: Fresh off the rail"><p align="center"><b>New in</b>: fresh off the rail</p></td>
    <td width="50%"><img src="docs/phone.webp" alt="Home, shop and a product page on a phone"><p align="center"><b>Phone</b>: home, shop, product</p></td>
  </tr>
</table>

<br>

## ✦ Pages

| Page | What's there |
|---|---|
| Home `/` | Intro, a shuffled look per flavour with Women / Men and Add the look |
| Shop `/shop` | All 42 pieces, five flavours |
| Product `/shop/<name>` | 42 pages: photos, price, colour, sizes, add to bag, delivery and returns |
| Looks `/looks` | Four complete outfits, one per flavour |
| New in `/new-in` | This week's drop |
| Search `/search` | Search across the catalogue |

<br>

## ✦ Stack

| | |
|---|---|
| **Site** | Pre-rendered React pages with scroll and hover animations, served as static files |
| **Checkout** | Shopify Storefront API (`cartCreate` → `checkoutUrl`), [`scripts/shopify-browser.js`](scripts/shopify-browser.js) |
| **Build** | [`scripts/build.mjs`](scripts/build.mjs): Node, no dependencies, `site/` → `dist/` + the checkout script with the store settings and product list |
| **Hosting** | Cloudflare Workers, static assets ([`wrangler.toml`](wrangler.toml)) |

<br>

## ✦ Getting started

```bash
git clone https://github.com/elmehdi-sekrare/scoop.git
cd scoop
cp .env.example .env   # store domain + Storefront token (optional: without it the bag says checkout isn't connected)
npm start              # builds dist/ and serves it on http://localhost:5346
```

Node 20+. No packages to install.

| Command | What it does |
|---|---|
| `npm run build` | builds the site into `dist/` |
| `npm start` | build + local preview on port 5346 |
| `npm run csv` | writes `shopify-products.csv` (Shopify product import) |
| `npm run check-store` | checks that every product and size is in the store at the right price |

<br>

## ✦ Shopify

The site shows prices in euros; the store sells in MAD (site price × 10, set in [`scripts/shopify.mjs`](scripts/shopify.mjs)).

1. Shopify admin → **Settings → Apps → Develop apps** → create an app with the Storefront API (`unauthenticated_read_product_listings`, `unauthenticated_write_checkouts`) → copy the **Storefront access token**.
2. Put the store domain and token in `.env` (local) and in Cloudflare's build variables (below).
3. **Products → Import** → [`shopify-products.csv`](shopify-products.csv). The photos are downloaded from the live site, so deploy first.
4. `npm run check-store` → every variant found at the right price. The checkout works right away: it looks the variants up when the shopper checks out.

<br>

## ✦ Deploy

1. Cloudflare → **Workers & Pages → Create → Import a repository** → pick `scoop`, project name **scoop**.
2. Build command: leave empty. Deploy command: `npx wrangler deploy` ([`wrangler.toml`](wrangler.toml) runs the build and uploads `dist/`).
3. **Settings → Build → Variables and secrets**: `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_TOKEN` (Text). The build stops without them, so a shop that can't sell never goes live.
4. **Deploy.** The site is live at `https://scoop.elmehdii.workers.dev`, and every push to `main` redeploys.

<br>

## ✦ Project structure

```
.
├── site/                  the site: pages, static/ scripts, styles, fonts and photos
├── scripts/
│   ├── build.mjs          site/ → dist/ + shopify.js + headers
│   ├── shopify-browser.js checkout in the browser (variant lookup + cartCreate)
│   ├── shopify.mjs        store settings (API version, market, handles, MAD rate)
│   ├── products.mjs       reads the 42 products from the product pages
│   ├── shopify-csv.mjs    product CSV for Shopify
│   ├── shopify-check.mjs  store check after the import
│   └── serve.mjs          local preview server
├── shopify-products.csv   ready to import
├── docs/                  README images
└── wrangler.toml          Cloudflare build + deploy settings
```

<br>

## ✦ Contact

**El Mehdi Sekrare**: web developer, Mohammedia, Morocco

[![LinkedIn](https://img.shields.io/badge/LinkedIn-El_Mehdi_Sekrare-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/el-mehdi-sekrare-77000629b)
[![Email](https://img.shields.io/badge/Email-elmehdisekrare%40gmail.com-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:elmehdisekrare@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-elmehdi--sekrare-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/elmehdi-sekrare)
[![Portfolio](https://img.shields.io/badge/Portfolio-elmehdii.workers.dev-111111?style=flat-square&logo=cloudflare&logoColor=white)](https://portfolio.elmehdii.workers.dev/)
