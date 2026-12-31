/**
 * Generates all 23 product detail pages under bakes/<id>/index.html from data/menu.json.
 * Run `node scripts/sync-menu-pages.mjs` after any menu, price, or variant update.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const menu = JSON.parse(fs.readFileSync(path.join(ROOT, "data/menu.json"), "utf8"));
const { config, categories, items } = menu;
const itemsById = new Map(items.map((item) => [item.id, item]));
const categoryLabelById = new Map(categories.map((cat) => [cat.id, cat.label]));

const CSS_VERSION = "20261230a";
const ANALYTICS_VERSION = "20261224d";
const APP_VERSION = "20261230a";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatCurrency(amount) {
  const sym = config.currencySymbol || "₹";
  return `${sym}${Number(amount).toLocaleString("en-IN")}`;
}

function buildWhatsAppHref(message) {
  return `https://api.whatsapp.com/send?phone=${config.whatsappNumber}&text=${encodeURIComponent(message)}`;
}

function getSizesSummary(item) {
  const fixed = (item.variants || []).filter((v) => !/custom/i.test(v.size)).map((v) => v.size);
  return fixed.join(" / ") || "Made to Order";
}

function getPriceBreakdownText(item) {
  const priced = (item.variants || []).filter((v) => typeof v.price === "number" && !Number.isNaN(v.price));
  if (!config.showPrices || priced.length === 0) {
    return "Shared transparently on WhatsApp";
  }
  const parts = priced.map((v) => `${v.size}: ${formatCurrency(v.price)}`);
  return `${parts.join(" · ")} (Custom quotes on WhatsApp)`;
}

function getHeadlinePriceText(item) {
  const priced = (item.variants || [])
    .map((v) => v.price)
    .filter((p) => typeof p === "number" && !Number.isNaN(p));
  if (!config.showPrices || priced.length === 0) return "";
  const minPrice = Math.min(...priced);
  return priced.length > 1 ? `From ${formatCurrency(minPrice)}` : formatCurrency(minPrice);
}

function getGanacheText(item) {
  if (item.ganacheIncluded) return "Includes Rich Chocolate Ganache Finish";
  if (!item.ganacheOption) return "";
  if (config.showPrices) {
    const fees = [
      ...new Set(
        (item.variants || [])
          .map((v) => v.ganachePrice)
          .filter((p) => typeof p === "number" && !Number.isNaN(p))
      )
    ];
    if (fees.length > 0) {
      return `Optional Chocolate Ganache (${fees.map((f) => `+${formatCurrency(f)}`).join(" / ")})`;
    }
  }
  return "Optional Chocolate Ganache Finish Available";
}

function getDefaultVariantIndex(item) {
  const variants = Array.isArray(item.variants) ? item.variants : [];
  if (variants.length === 0 || !item.defaultOrderSize) return 0;
  const matched = variants.findIndex(
    (v) => v.size.toLowerCase() === item.defaultOrderSize.toLowerCase()
  );
  return matched >= 0 ? matched : 0;
}

function buildRelatedVariantsHtml(item) {
  const pills = (item.variants || [])
    .map((v) => {
      const priceSuffix =
        config.showPrices && typeof v.price === "number" && !Number.isNaN(v.price)
          ? ` · ${formatCurrency(v.price)}`
          : "";
      const isCustom = /custom/i.test(v.size);
      const cls = isCustom ? "variant-pill is-custom" : "variant-pill";
      return `<span class="${cls}">${escapeHtml(`${v.size}${priceSuffix}`)}</span>`;
    })
    .join("");
  return `<div class="variant-row">${pills}</div>`;
}

function buildDetailVariantsHtml(item) {
  const variants = Array.isArray(item.variants) ? item.variants : [];
  const defaultIdx = getDefaultVariantIndex(item);

  const pills = variants
    .map((v, idx) => {
      const priceSuffix =
        config.showPrices && typeof v.price === "number" && !Number.isNaN(v.price)
          ? ` · ${formatCurrency(v.price)}`
          : "";
      const isCustom = /custom/i.test(v.size);
      const isActive = idx === defaultIdx;
      const cls = [
        "variant-pill",
        isCustom ? "is-custom" : "",
        isActive ? "is-active" : ""
      ]
        .filter(Boolean)
        .join(" ");
      return `<button type="button" class="${cls}" data-detail-size="${idx}" aria-pressed="${isActive ? "true" : "false"}">${escapeHtml(`${v.size}${priceSuffix}`)}</button>`;
    })
    .join("");

  return `
            <div class="detail-selector-group">
              <span class="detail-selector-label">Select Size</span>
              <div class="variant-row detail-variant-row" id="detail-variant-row" role="group" aria-label="Choose size">${pills}</div>
            </div>`;
}

function getDefaultVariantHeadlinePrice(item) {
  const variants = Array.isArray(item.variants) ? item.variants : [];
  const v = variants[getDefaultVariantIndex(item)] || variants[0];
  if (!config.showPrices) return "";
  if (v && typeof v.price === "number" && !Number.isNaN(v.price)) {
    return formatCurrency(v.price);
  }
  return getHeadlinePriceText(item);
}

function buildDetailGanacheHtml(item) {
  if (item.ganacheIncluded) {
    return `<p class="ganache-note">Includes Rich Chocolate Ganache Finish</p>`;
  }
  if (!item.ganacheOption) return "";
  const variants = Array.isArray(item.variants) ? item.variants : [];
  const defaultVariant = variants[getDefaultVariantIndex(item)] || variants[0];
  const isCustom = /custom/i.test(defaultVariant?.size || "");
  const gPrice =
    defaultVariant && typeof defaultVariant.ganachePrice === "number" && !Number.isNaN(defaultVariant.ganachePrice)
      ? defaultVariant.ganachePrice
      : item.ganachePrice;
  const suffix =
    config.showPrices && typeof gPrice === "number" && !Number.isNaN(gPrice)
      ? ` <span class="price-nowrap">(+${escapeHtml(formatCurrency(gPrice))})</span>`
      : "";
  return `
            <label class="detail-ganache-opt" id="detail-ganache-opt"${isCustom ? " hidden" : ""}>
              <input type="checkbox" id="detail-ganache-checkbox" />
              <span id="detail-ganache-label">Add Chocolate Ganache Finish${suffix}</span>
            </label>`;
}

function getRelatedIds(item, existingHtml) {
  if (existingHtml) {
    const ids = [...existingHtml.matchAll(/href="\.\.\/\.\.\/bakes\/([^/]+)\/"/g)]
      .map((m) => m[1])
      .filter((id, idx, arr) => id !== item.id && itemsById.has(id) && arr.indexOf(id) === idx);
    if (ids.length >= 3) return ids.slice(0, 3);
  }
  return items.filter((other) => other.id !== item.id).slice(0, 3).map((other) => other.id);
}

function renderRelatedCard(rel) {
  const catLabel = categoryLabelById.get(rel.category) || "";
  const relHref = `../../bakes/${encodeURIComponent(rel.id)}/`;
  const headlinePrice = getHeadlinePriceText(rel);
  const priceHtml = headlinePrice
    ? `<span class="price-value">${escapeHtml(headlinePrice)}</span>`
    : `<span class="price-note">${escapeHtml(config.priceHiddenLabel)}</span>`;
  return `
          <article class="product-card">
            <a href="${relHref}" class="product-media" aria-label="View Eggless ${escapeHtml(rel.name)}">
              <img src="../../${escapeHtml(rel.image)}" alt="Eggless ${escapeHtml(rel.name)} — Olia Bakes Delhi" loading="lazy" decoding="async" />
            </a>${rel.imageNote ? `\n            <p class="product-card-caption">${escapeHtml(rel.imageNote)}</p>` : ""}
            <div class="product-body">
              <div class="product-meta-row">
                <span class="diet-tag"><span class="veg-dot" aria-hidden="true"></span>100% Eggless</span>
                <span class="product-cat-label">${escapeHtml(catLabel)}</span>
              </div>
              <h3 class="product-title"><a href="${relHref}">${escapeHtml(rel.name)}</a></h3>
              <p class="product-desc">${escapeHtml(rel.description)}</p>
              ${buildRelatedVariantsHtml(rel)}
              <div class="product-footer">
                ${priceHtml}
                <div class="card-cta-group">
                  <button type="button"
                          class="btn-inquiry-toggle"
                          data-inquiry-id="${escapeHtml(rel.id)}"
                          aria-pressed="false">
                    + Add
                  </button>
                </div>
              </div>
            </div>
          </article>`;
}

function buildProductOffersSchema(item, canonicalUrl) {
  const priced = (item.variants || [])
    .map((v) => v.price)
    .filter((p) => typeof p === "number" && !Number.isNaN(p));
  const seller = {
    "@type": "Bakery",
    name: "Olia Bakes",
    telephone: "+91-78891-13434"
  };

  if (config.showPrices && priced.length > 1) {
    return {
      "@type": "AggregateOffer",
      lowPrice: Math.min(...priced),
      highPrice: Math.max(...priced),
      offerCount: priced.length,
      priceCurrency: "INR",
      availability: "https://schema.org/PreOrder",
      url: canonicalUrl,
      seller
    };
  }

  const singleOffer = {
    "@type": "Offer",
    availability: "https://schema.org/PreOrder",
    priceCurrency: "INR",
    url: canonicalUrl,
    seller
  };
  if (config.showPrices && priced.length === 1) {
    singleOffer.price = priced[0];
  }
  return singleOffer;
}

function renderProductPage(item, relatedIds) {
  const catLabel = categoryLabelById.get(item.category) || "Bakes";
  const canonicalUrl = `https://oliabakes.com/bakes/${item.id}/`;
  const cleanImagePath = item.image.split("?")[0];
  const fullImageUrl = `https://oliabakes.com/${cleanImagePath}`;
  const sizesSummary = getSizesSummary(item);
  const pageTitle = `Eggless ${item.name} — ${sizesSummary} | Olia Bakes Delhi`;
  const hasCustomSizes = (item.variants || []).some((v) => /custom/i.test(v.size));
  const sizeDescList = hasCustomSizes ? `${sizesSummary}; custom sizes available` : sizesSummary;
  const metaDesc = `Order 100% Eggless ${item.name} (${sizeDescList}) in New Delhi from Olia Bakes. ${item.description} Pre-orders daily 9 AM – 9 PM on WhatsApp ${config.displayPhone}.`;
  const detailPrice = getDefaultVariantHeadlinePrice(item);
  const headlinePrice = getHeadlinePriceText(item);
  const ganacheText = getGanacheText(item);
  const defaultWaHref = buildWhatsAppHref(config.defaultGreeting);

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: pageTitle,
    description: item.description,
    image: fullImageUrl,
    url: canonicalUrl,
    category: catLabel,
    brand: { "@type": "Brand", name: "Olia Bakes" },
    offers: buildProductOffersSchema(item, canonicalUrl)
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Olia Bakes Home", item: "https://oliabakes.com/" },
      { "@type": "ListItem", position: 2, name: catLabel, item: "https://oliabakes.com/#menu" },
      { "@type": "ListItem", position: 3, name: `Eggless ${item.name}`, item: canonicalUrl }
    ]
  };

  const finishSpecHtml = item.ganacheIncluded
    ? "\n              <div><strong>Finish:</strong> Signature Chocolate Ganache Finish (Included)</div>"
    : item.ganacheOption
      ? `\n              <div><strong>Finish Option:</strong> ${escapeHtml(ganacheText)}</div>`
      : "";

  const availableSizesSpec = hasCustomSizes ? `${sizesSummary} (Custom Sizes Available)` : sizesSummary;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${canonicalUrl}" />

  <meta property="og:type" content="product" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:image" content="${fullImageUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <meta name="twitter:image" content="${fullImageUrl}" />

  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-5Z435C3EV4"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-5Z435C3EV4');
  </script>

  <!-- Microsoft Clarity -->
  <script type="text/javascript">
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "zya3ak5uhm");
  </script>

  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="shortcut icon" href="/favicon.ico" />
  <link rel="icon" type="image/png" sizes="48x48" href="/images/favicon-48x48.png" />
  <link rel="icon" type="image/png" sizes="96x96" href="/images/favicon-96x96.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/images/favicon-192x192.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/images/favicon.png" />
  <link rel="manifest" href="/site.webmanifest" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap" rel="stylesheet" />

  <link rel="stylesheet" href="../../styles/main.css?v=${CSS_VERSION}" />

  <script type="application/ld+json">
${JSON.stringify(productSchema, null, 2)}
  </script>
  <script type="application/ld+json">
${JSON.stringify(breadcrumbSchema, null, 2)}
  </script>
</head>
<body id="top" data-base-path="../../">
  <div class="announcement-bar" role="region" aria-label="Bakery highlights">
    <div class="container announcement-inner">
      <span class="eggless-pill"><span class="veg-dot" aria-hidden="true"></span> 100% Eggless</span>
      <span class="announcement-sep" aria-hidden="true">·</span>
      <span>Open Daily 9 AM – 9 PM</span>
      <span class="announcement-sep hide-sm" aria-hidden="true">·</span>
      <span class="hide-sm">Pre-Orders Only</span>
      <span class="announcement-sep hide-sm" aria-hidden="true">·</span>
      <span class="announcement-promo">Free Delivery up to ₹150 on orders ₹1,199+</span>
      <span class="announcement-sep hide-sm" aria-hidden="true">·</span>
      <a href="https://chat.whatsapp.com/Lk02uP76OvaHkhuLVcxC26" class="announcement-group-link" target="_blank" rel="noopener noreferrer">
        <span class="wa-icon" aria-hidden="true"></span>
        <span>Join Offers &amp; Batch Drops</span>
      </a>
    </div>
  </div>

  <header class="site-header">
    <div class="container header-inner">
      <a href="../../" class="brand-lockup" aria-label="Olia Bakes Home">
        <img src="../../images/olia-logo.png" alt="Olia Bakes crest logo" class="brand-logo" width="62" height="54" />
        <span class="brand-divider" aria-hidden="true"></span>
        <span class="brand-name">Olia Bakes</span>
      </a>

      <nav class="main-nav" aria-label="Primary navigation">
        <a href="../../#bestsellers">Bestsellers</a>
        <a href="../../#menu">Full Menu</a>
        <a href="../../#custom-order">Custom Orders</a>
        <a href="../../#reviews">Reviews</a>
        <a href="../../#faq">FAQ</a>
      </nav>

      <div class="header-actions">
        <button class="nav-toggle" type="button" aria-label="Toggle menu" aria-expanded="false" aria-controls="mobile-nav">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>

    <div class="mobile-nav" id="mobile-nav" hidden>
      <a href="../../#bestsellers">Signature Bestsellers</a>
      <a href="../../#menu">Freshly Baked Menu</a>
      <a href="../../#craft">Best Quality Ingredients</a>
      <a href="../../#custom-order">Custom &amp; Bulk Orders</a>
      <a href="../../#reviews">Google Reviews &amp; Instagram</a>
      <a href="../../#faq">Pre-Order FAQ</a>
    </div>
  </header>

  <main>
    <section class="product-detail-section" data-product-id="${escapeHtml(item.id)}">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="../../">Home</a>
          <span aria-hidden="true">/</span>
          <a href="../../#menu">${escapeHtml(catLabel)}</a>
          <span aria-hidden="true">/</span>
          <span>Eggless ${escapeHtml(item.name)}</span>
        </nav>

        <div class="product-detail-grid">
          <div class="product-detail-media">
            <img src="../../${escapeHtml(item.image)}" alt="${escapeHtml(pageTitle)}" width="900" height="675" />${item.imageNote ? `\n            <p class="product-detail-caption">${escapeHtml(item.imageNote)}</p>` : ""}
          </div>

          <div class="product-detail-info">
            <div class="hero-badges">
              <span class="badge badge-eggless"><span class="veg-dot" aria-hidden="true"></span>100% Eggless</span>
              <span class="badge badge-rating">${escapeHtml(catLabel)} · New Delhi</span>
            </div>

            <h1>Eggless ${escapeHtml(item.name)}</h1>
            ${detailPrice ? `<p class="product-detail-price" id="detail-price">${escapeHtml(detailPrice)}</p>` : headlinePrice ? `<p class="product-detail-price" id="detail-price">${escapeHtml(headlinePrice)}</p>` : ""}
            <p class="product-detail-desc">${escapeHtml(item.description)}</p>

            ${buildDetailVariantsHtml(item)}
            ${buildDetailGanacheHtml(item)}

            <div class="product-detail-specs">
              <div><strong>Available Sizes:</strong> ${escapeHtml(availableSizesSpec)}</div>${finishSpecHtml}
              <div><strong>Ingredients Standard:</strong> Pure Butter, Rich Chocolate, Premium Flour · 100% Eggless</div>
              <div><strong>Ordering Model:</strong> Baked Fresh on Pre-Order · Daily 9 AM – 9 PM</div>
              <div><strong>Pricing:</strong> ${escapeHtml(getPriceBreakdownText(item))}</div>
            </div>

            <div class="product-detail-actions">
              <button type="button"
                      class="btn-inquiry-toggle btn-inquiry-lg"
                      id="detail-add-btn"
                      data-detail-add="${escapeHtml(item.id)}"
                      aria-pressed="false">
                + Add
              </button>
              <a href="../../#menu" class="btn btn-outline btn-lg">← Back to Full Menu</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-linen">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">More 100% Eggless Bakes</span>
          <h2>You May Also Love</h2>
        </div>
        <div class="menu-grid">
          ${relatedIds.map((id) => renderRelatedCard(itemsById.get(id))).join("\n")}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <div class="footer-brand-lockup">
          <img src="../../images/olia-logo-light.png" alt="Olia Bakes crest logo" class="footer-logo" width="72" height="63" />
          <span class="footer-brand-divider" aria-hidden="true"></span>
          <span class="footer-brand-name">Olia Bakes</span>
        </div>
        <p class="footer-tagline">Thoughtfully baked, Made to be Savoured.</p>
        <p class="footer-loc">Handcrafted · 100% Eggless</p>
        <p class="footer-loc">Pre-Orders Only · Open Daily 9 AM – 9 PM</p>
        <p class="footer-loc">FSSAI Reg. No. 23326002003412 · Dept. of Food Safety, Govt. of Delhi</p>
      </div>

      <div class="footer-col">
        <h4>Quick Links</h4>
        <ul>
          <li><a href="../../#bestsellers">Customer Favourites</a></li>
          <li><a href="../../#menu">Freshly Baked Menu</a></li>
          <li><a href="../../#custom-order">Custom &amp; Bulk Orders</a></li>
          <li><a href="../../#reviews">Google Reviews</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h4>Order &amp; Connect</h4>
        <ul>
          <li><a href="${escapeHtml(defaultWaHref)}" target="_blank" rel="noopener noreferrer" data-whatsapp-default>WhatsApp: +91 78891 13434</a></li>
          <li><a href="https://chat.whatsapp.com/Lk02uP76OvaHkhuLVcxC26" target="_blank" rel="noopener noreferrer">WhatsApp Offers &amp; Drops Group</a></li>
          <li><a href="tel:+917889113434">Call: +91 78891 13434</a></li>
          <li><a href="https://www.instagram.com/olia.bakes/" target="_blank" rel="noopener noreferrer">Instagram: @olia.bakes</a></li>
          <li><a href="https://maps.app.goo.gl/cQvXvjM3hAV7FFL6A" target="_blank" rel="noopener noreferrer">Google Business Profile</a></li>
        </ul>
      </div>
    </div>

    <div class="container footer-bottom">
      <span>© 2026 Olia Bakes · New Delhi, India. All rights reserved.</span>
      <span>FSSAI Reg. No. 23326002003412 · 100% Eggless</span>
    </div>
  </footer>

  <script src="../../scripts/analytics.js?v=${ANALYTICS_VERSION}" defer></script>
  <script src="../../scripts/app.js?v=${APP_VERSION}" defer></script>
</body>
</html>
`;
}

let updatedCount = 0;
for (const item of items) {
  const outPath = path.join(ROOT, "bakes", item.id, "index.html");
  const existingHtml = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
  const relatedIds = getRelatedIds(item, existingHtml);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, renderProductPage(item, relatedIds), "utf8");
  updatedCount += 1;
}
console.log(`Synced ${updatedCount} product pages from data/menu.json`);
