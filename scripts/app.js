(() => {
  const state = {
    data: null,
    reviewsData: null,
    activeCategory: "all",
    searchQuery: ""
  };

  const elements = {
    bestsellersGrid: document.getElementById("bestsellers-grid"),
    categoryTabs: document.getElementById("category-tabs"),
    menuGrid: document.getElementById("menu-grid"),
    menuEmpty: document.getElementById("menu-empty"),
    menuSearch: document.getElementById("menu-search"),
    conciergeForm: document.getElementById("concierge-form"),
    previewText: document.getElementById("whatsapp-preview-text"),
    reviewsList: document.getElementById("reviews-list"),
    reviewsSummaryText: document.getElementById("reviews-summary-text"),
    heroRatingLabel: document.getElementById("hero-rating-label"),
    navToggle: document.querySelector(".nav-toggle"),
    mobileNav: document.getElementById("mobile-nav"),
    yearSpan: document.getElementById("current-year")
  };

  function buildWhatsAppUrl(number, message) {
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getCategoryLabel(catId) {
    if (!state.data) return "";
    const match = state.data.categories.find((c) => c.id === catId);
    return match ? match.label : "";
  }

  function formatVariantsHtml(item, config) {
    if (!config.showSizes && !config.showPrices) return "";
    if (!Array.isArray(item.variants) || item.variants.length === 0) return "";

    const pills = item.variants
      .map((variant) => {
        const sizePart = config.showSizes && variant.size ? variant.size : "";
        const pricePart =
          config.showPrices && variant.price !== null && variant.price !== undefined
            ? `${config.currencySymbol}${variant.price}`
            : "";

        const label = [sizePart, pricePart].filter(Boolean).join(" · ");
        return label ? `<span class="variant-pill">${escapeHtml(label)}</span>` : "";
      })
      .filter(Boolean)
      .join("");

    return pills ? `<div class="variant-row">${pills}</div>` : "";
  }

  function formatFooterPriceHtml(item, config) {
    if (config.showPrices && Array.isArray(item.variants)) {
      const priced = item.variants
        .map((v) => v.price)
        .filter((p) => typeof p === "number" && !Number.isNaN(p));
      if (priced.length > 0) {
        const minPrice = Math.min(...priced);
        const prefix = priced.length > 1 ? "From " : "";
        return `<span class="price-value">${prefix}${escapeHtml(config.currencySymbol)}${minPrice}</span>`;
      }
    }
    return `<span class="price-note">${escapeHtml(config.priceHiddenLabel)}</span>`;
  }

  function renderCard(item, config) {
    const itemMessage = `Hi Olia Bakes! I'd like to pre-order "${item.name}" (100% eggless). Could you share availability & pricing?`;
    const waHref = buildWhatsAppUrl(config.whatsappNumber, itemMessage);
    const badgeHtml = item.badge
      ? `<span class="card-badge">${escapeHtml(item.badge)}</span>`
      : "";

    return `
      <article class="product-card">
        <div class="product-media">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)} — 100% Eggless by Olia Bakes" loading="lazy" decoding="async" />
          ${badgeHtml}
        </div>
        <div class="product-body">
          <div class="product-meta-row">
            <span class="diet-tag">
              <span class="veg-dot" aria-hidden="true"></span>
              100% Eggless
            </span>
            <span class="product-cat-label">${escapeHtml(getCategoryLabel(item.category))}</span>
          </div>
          <h3 class="product-title">${escapeHtml(item.name)}</h3>
          <p class="product-desc">${escapeHtml(item.description)}</p>
          ${formatVariantsHtml(item, config)}
          <div class="product-footer">
            ${formatFooterPriceHtml(item, config)}
            <a href="${waHref}"
               class="btn btn-whatsapp btn-sm"
               target="_blank"
               rel="noopener noreferrer">
              <span class="wa-icon" aria-hidden="true"></span>
              Order
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function renderBestsellers() {
    if (!state.data || !elements.bestsellersGrid) return;
    const { items, config } = state.data;
    const featured = items.filter((item) => item.featured).slice(0, 4);
    elements.bestsellersGrid.innerHTML = featured.map((item) => renderCard(item, config)).join("");
  }

  function renderCategoryTabs() {
    if (!state.data || !elements.categoryTabs) return;
    elements.categoryTabs.innerHTML = state.data.categories
      .map((cat) => {
        const activeClass = cat.id === state.activeCategory ? " is-active" : "";
        const selected = cat.id === state.activeCategory ? "true" : "false";
        return `
          <button type="button"
                  class="cat-tab${activeClass}"
                  role="tab"
                  aria-selected="${selected}"
                  data-category="${escapeHtml(cat.id)}">
            ${escapeHtml(cat.label)}
          </button>
        `;
      })
      .join("");
  }

  function renderMenuGrid() {
    if (!state.data || !elements.menuGrid) return;
    const { items, config } = state.data;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = items.filter((item) => {
      const catMatch = state.activeCategory === "all" || item.category === state.activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        getCategoryLabel(item.category).toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      elements.menuGrid.innerHTML = "";
      elements.menuEmpty.hidden = false;
      return;
    }

    elements.menuEmpty.hidden = true;
    elements.menuGrid.innerHTML = filtered.map((item) => renderCard(item, config)).join("");
  }

  function renderStarsText(rating) {
    const clamped = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    return "★".repeat(clamped) + "☆".repeat(5 - clamped);
  }

  function renderReviews() {
    if (!state.reviewsData || !elements.reviewsList) return;
    const { config = {}, reviews = [] } = state.reviewsData;

    const avg = Number(config.averageRating || 5).toFixed(1);
    const total = Number(config.totalReviews || reviews.length || 1);
    const reviewWord = total === 1 ? "Review" : "Reviews";

    if (elements.reviewsSummaryText) {
      elements.reviewsSummaryText.textContent = `${config.source || "Google Business Profile"} · ${avg} ★ (${total} ${reviewWord})`;
    }
    if (elements.heroRatingLabel) {
      elements.heroRatingLabel.textContent = `${avg} on Google`;
    }

    const maxDisplayed = Number(config.maxDisplayed || 6);
    const sorted = [...reviews]
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, maxDisplayed);

    if (sorted.length === 0) {
      elements.reviewsList.innerHTML = '<p class="price-note">Reviews coming soon on Google Maps.</p>';
      return;
    }

    const compactClass = sorted.length > 1 ? " is-multi" : "";
    elements.reviewsList.className = `reviews-list${compactClass}`;
    elements.reviewsList.innerHTML = sorted
      .map((rev) => {
        const meta = [rev.verifiedLabel, rev.relativeDate].filter(Boolean).join(" · ");
        return `
          <article class="review-item">
            <div class="review-item-head">
              <div class="review-author">
                <strong>${escapeHtml(rev.author)}</strong>
                ${meta ? `<span>${escapeHtml(meta)}</span>` : ""}
              </div>
              <span class="stars" aria-label="${escapeHtml(rev.rating)} out of 5 stars">${renderStarsText(rev.rating)}</span>
            </div>
            <blockquote class="review-quote${compactClass}">“${escapeHtml(rev.text)}”</blockquote>
          </article>
        `;
      })
      .join("");
  }

  function buildConciergeMessage() {
    const occasion = document.getElementById("order-occasion")?.value || "Pre-Order";
    const item = document.getElementById("order-item")?.value.trim() || "Assorted Tea Cakes / Muffins";
    const dateVal = document.getElementById("order-date")?.value;
    const area = document.getElementById("order-area")?.value.trim() || "New Delhi";
    const notes = document.getElementById("order-notes")?.value.trim();

    const parts = [
      "Hi Olia Bakes! I'd like to place a 100% eggless pre-order:",
      `• Occasion: ${occasion}`,
      `• Bake / Flavour: ${item}`,
      dateVal ? `• Preferred Date: ${dateVal}` : "• Preferred Date: Flexible / Upcoming",
      `• Location: ${area}`
    ];

    if (notes) {
      parts.push(`• Notes: ${notes}`);
    }

    parts.push("Please share availability, sizes & pricing.");
    return parts.join("\n");
  }

  function updateConciergePreview() {
    if (!elements.previewText) return;
    elements.previewText.textContent = buildConciergeMessage();
  }

  function bindEvents() {
    if (elements.categoryTabs) {
      elements.categoryTabs.addEventListener("click", (event) => {
        const btn = event.target.closest(".cat-tab");
        if (!btn) return;
        state.activeCategory = btn.dataset.category || "all";
        renderCategoryTabs();
        renderMenuGrid();
      });
    }

    if (elements.menuSearch) {
      elements.menuSearch.addEventListener("input", (event) => {
        state.searchQuery = event.target.value;
        renderMenuGrid();
      });
    }

    if (elements.conciergeForm) {
      elements.conciergeForm.addEventListener("input", updateConciergePreview);
      elements.conciergeForm.addEventListener("change", updateConciergePreview);
      elements.conciergeForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const number = state.data?.config?.whatsappNumber || "917889113434";
        const url = buildWhatsAppUrl(number, buildConciergeMessage());
        window.open(url, "_blank", "noopener,noreferrer");
      });
    }

    if (elements.navToggle && elements.mobileNav) {
      elements.navToggle.addEventListener("click", () => {
        const isOpen = elements.navToggle.getAttribute("aria-expanded") === "true";
        elements.navToggle.setAttribute("aria-expanded", String(!isOpen));
        elements.mobileNav.hidden = isOpen;
      });

      elements.mobileNav.addEventListener("click", (event) => {
        if (event.target.tagName === "A") {
          elements.navToggle.setAttribute("aria-expanded", "false");
          elements.mobileNav.hidden = true;
        }
      });
    }
  }

  function syncGlobalWhatsAppLinks(config) {
    if (!config) return;
    const defaultHref = buildWhatsAppUrl(config.whatsappNumber, config.defaultGreeting);
    document.querySelectorAll("[data-whatsapp-default]").forEach((anchor) => {
      anchor.setAttribute("href", defaultHref);
    });
  }

  async function loadMenu() {
    try {
      const response = await fetch("data/menu.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.data = await response.json();
      syncGlobalWhatsAppLinks(state.data.config);
      renderBestsellers();
      renderCategoryTabs();
      renderMenuGrid();
    } catch (err) {
      if (elements.menuGrid) {
        elements.menuGrid.innerHTML =
          '<p class="price-note">Menu could not load right now—please message us directly on WhatsApp (+91 78891 13434) for our fresh menu.</p>';
      }
      console.error("Failed to load menu.json:", err);
    }
  }

  async function loadReviews() {
    try {
      const response = await fetch("data/reviews.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.reviewsData = await response.json();
      renderReviews();
    } catch (err) {
      if (elements.reviewsList) {
        elements.reviewsList.innerHTML =
          '<p class="price-note">Read customer reviews directly on our Google Business Profile.</p>';
      }
      console.error("Failed to load reviews.json:", err);
    }
  }

  function init() {
    if (elements.yearSpan) {
      elements.yearSpan.textContent = String(new Date().getFullYear());
    }

    updateConciergePreview();
    bindEvents();
    loadMenu();
    loadReviews();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
