// Browser side of the checkout. The build writes this to dist/shopify.js with the store settings and the
// product list filled in. The bag's "Checkout" button calls window.scoopCheckout():
//   1. reads the bag (localStorage "scoop-bag": [{ name, size, qty, … }])
//   2. finds each line's Shopify variant: product handle (from its name) + Size (one Storefront query)
//   3. cartCreate → problems are shown in a message above the bag, never a silent failure
//   4. otherwise the shopper goes to Shopify's secure checkout (cart.checkoutUrl)
(() => {
  const C = __SCOOP_SHOP__; // { domain, token, version, country, prefix, products: { "<name, lower case>": "<handle>" } } or null
  let busy = false, box;
  const say = (t) => {
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("role", "alert");
      box.style.cssText = "position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483001;max-width:min(440px,calc(100vw - 32px));padding:14px 18px;border-radius:16px;background:#17140F;color:#F7F3EC;font:500 14px/1.45 Satoshi,Inter,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.25);text-align:center";
      document.body.appendChild(box);
    }
    box.textContent = t;
    box.hidden = false;
    clearTimeout(say.t);
    say.t = setTimeout(() => { box.hidden = true; }, 6000);
  };

  async function gql(query, variables) {
    const res = await fetch(`https://${C.domain}/api/${C.version}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": C.token },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || json.errors) throw new Error(json?.errors?.[0]?.message || `Shopify answered ${res.status}`);
    return json.data;
  }

  window.scoopCheckout = async () => {
    if (!C) return say("Checkout isn't connected to a store yet.");
    if (busy) return;
    let bag = [];
    try { bag = JSON.parse(localStorage.getItem("scoop-bag") || "[]"); } catch (e) {}
    bag = (Array.isArray(bag) ? bag : []).filter((i) => i && i.name && i.qty > 0);
    if (!bag.length) return say("Your bag is empty.");
    const unknown = bag.filter((i) => !C.products[i.name.toLowerCase()]);
    if (unknown.length) return say(`${unknown.map((i) => i.name).join(", ")} isn't sold any more. Remove it from your bag and try again.`);
    busy = true;
    say("Taking you to secure checkout…");
    try {
      const handles = [...new Set(bag.map((i) => C.prefix + C.products[i.name.toLowerCase()]))];
      const vars = handles.map((_, n) => `$h${n}: String!`).join(", ");
      const fields = handles.map((_, n) => `p${n}: product(handle: $h${n}) { handle title variants(first: 100) { nodes { id availableForSale selectedOptions { name value } } } }`).join("\n");
      const data = await gql(`query ScoopBag(${vars}, $country: CountryCode) @inContext(country: $country) {\n${fields}\n}`,
        Object.assign({ country: C.country }, ...handles.map((h, n) => ({ ["h" + n]: h }))));
      const products = Object.fromEntries(handles.map((h, n) => [h, data["p" + n]]));
      const lines = [], problems = [];
      for (const i of bag) {
        const p = products[C.prefix + C.products[i.name.toLowerCase()]];
        const variants = p ? p.variants.nodes : [];
        const v = i.size ? variants.find((v) => v.selectedOptions.some((o) => o.name === "Size" && o.value === String(i.size))) : variants.length === 1 ? variants[0] : null;
        if (!p) problems.push(`${i.name} isn't sold any more.`);
        else if (!v) problems.push(i.size ? `${i.name} in size ${i.size} isn't sold any more.` : `Pick a size for the ${i.name.toLowerCase()} on its page first.`);
        else if (!v.availableForSale) problems.push(`${i.name} in size ${i.size} is sold out.`);
        else lines.push({ merchandiseId: v.id, quantity: i.qty });
      }
      if (problems.length) return say(problems.join(" "));

      const { cartCreate } = await gql(`mutation ScoopCheckout($input: CartInput!, $country: CountryCode) @inContext(country: $country) {
  cartCreate(input: $input) { cart { checkoutUrl totalQuantity } userErrors { message } warnings { message } }
}`, { input: { lines, buyerIdentity: { countryCode: C.country } }, country: C.country });
      const { cart, userErrors, warnings } = cartCreate;
      if (userErrors.length) return say(userErrors.map((e) => e.message).join(" "));
      if (!cart?.checkoutUrl) return say("Checkout isn't available right now. Please try again.");
      const wanted = lines.reduce((n, l) => n + l.quantity, 0);
      if (warnings.length && cart.totalQuantity < wanted) return say(warnings.map((w) => w.message).join(" "));
      window.location.assign(cart.checkoutUrl);
    } catch (e) {
      console.error("Checkout failed:", e);
      say("Checkout failed. Please check your connection and try again.");
    } finally {
      busy = false;
    }
  };
})();
