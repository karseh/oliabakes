(() => {
  const MOBILE_BREAKPOINT = 768;
  const MOBILE_INITIAL_MENU_COUNT = 6;
  const SLIDE_INTERVAL_MS = 3800;
  const BASKET_STORAGE_KEY = "oliaBakesBasketV1";
  const BASE_PATH = document.body?.getAttribute("data-base-path") || "";

  function resolveAssetPath(relPath) {
    if (!relPath) return "";
    if (/^(?:https?:|data:|\/)/i.test(relPath)) return relPath;
    return `${BASE_PATH}${relPath}`;
  }

  const state = {
    data: null,
    reviewsData: null,
    activeCategory: "all",
    searchQuery: "",
    showAllMobile: false,
    basket: new Map(), // itemId -> { itemId, variantIndex, ganache, qty }
    hasAutoOpenedDrawer: false,
    isDrawerOpen: false,
    activeSlide: 0
  };

  const detailState = {
    sectionEl: null,
    itemId: "",
    variantIndex: 0,
    ganache: false,
    userSelected: false
  };

  const elements = {
    bestsellersGrid: document.getElementById("bestsellers-grid"),
    categoryTabs: document.getElementById("category-tabs"),
    menuGrid: document.getElementById("menu-grid"),
    menuEmpty: document.getElementById("menu-empty"),
    menuExpandWrap: document.getElementById("menu-expand-wrap"),
    menuExpandBtn: document.getElementById("menu-expand-btn"),
    menuSearch: document.getElementById("menu-search"),
    basketFab: null,
    basketFabLabel: null,
    basketBackdrop: null,
    basketDrawer: null,
    basketDrawerCount: null,
    basketCloseBtn: null,
    basketItems: null,
    basketUpsell: null,
    basketUpsellList: null,
    basketNotesCard: null,
    basketDate: null,
    basketArea: null,
    basketNotes: null,
    basketTotalLabel: null,
    basketTotalValue: null,
    basketTotalSub: null,
    basketDeliveryPromo: null,
    basketWaBtn: null,
    basketContinueBtn: null,
    basketClearBtn: null,
    detailSection: document.querySelector(".product-detail-section[data-product-id]"),
    detailPrice: document.getElementById("detail-price"),
    detailVariants: document.getElementById("detail-variant-row"),
    detailGanacheOpt: document.getElementById("detail-ganache-opt"),
    detailGanacheCheckbox: document.getElementById("detail-ganache-checkbox"),
    detailGanacheLabel: document.getElementById("detail-ganache-label"),
    detailAddBtn: document.getElementById("detail-add-btn"),
    conciergeForm: document.getElementById("concierge-form"),
    orderItemInput: document.getElementById("order-item"),
    copyPhoneBtn: document.getElementById("copy-phone-btn"),
    previewText: document.getElementById("whatsapp-preview-text"),
    reviewsList: document.getElementById("reviews-list"),
    reviewsSummaryText: document.getElementById("reviews-summary-text"),
    reviewsViewAllBtn: document.getElementById("reviews-view-all-btn"),
    heroRatingLabel: document.getElementById("hero-rating-label"),
    slideshow: document.getElementById("hero-slideshow"),
    slideCaption: document.getElementById("slide-caption"),
    navToggle: document.querySelector(".nav-toggle"),
    mobileNav: document.getElementById("mobile-nav"),
    yearSpan: document.getElementById("current-year")
  };

  function ensureBasketDrawerMounted() {
    if (document.getElementById("basket-drawer")) return;
    const container = document.createElement("div");
    container.innerHTML = `
      <button type="button"
              class="basket-fab"
              id="basket-fab"
              hidden
              aria-haspopup="dialog"
              aria-controls="basket-drawer"
              aria-expanded="false">
        <span class="basket-fab-dot" aria-hidden="true"></span>
        <span id="basket-fab-label">0 Bakes · View List</span>
        <span class="basket-fab-arrow" aria-hidden="true">→</span>
      </button>

      <div class="basket-backdrop" id="basket-backdrop" hidden></div>
      <aside class="basket-drawer"
             id="basket-drawer"
             role="dialog"
             aria-modal="true"
             aria-labelledby="basket-drawer-title"
             aria-hidden="true"
             hidden>
        <div class="basket-drawer-head">
          <div>
            <span class="eyebrow">WhatsApp Pre-Order</span>
            <h2 id="basket-drawer-title">Your Selection (<span id="basket-drawer-count">0</span>)</h2>
          </div>
          <button type="button" class="basket-close-btn" id="basket-close-btn" aria-label="Close selection drawer">×</button>
        </div>

        <div class="basket-drawer-body">
          <div class="basket-items" id="basket-items"></div>

          <div class="basket-notes-card" id="basket-notes-card" hidden>
            <div class="basket-notes-row">
              <div class="form-field">
                <label for="basket-date">Preferred Date</label>
                <div class="date-input-wrap">
                  <input type="text"
                         id="basket-date"
                         readonly
                         class="date-picker-input"
                         data-date-picker
                         placeholder="Select date..."
                         autocomplete="off" />
                  <button type="button" class="date-picker-icon" aria-label="Open calendar" tabindex="-1">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  </button>
                </div>
              </div>
              <div class="form-field">
                <label for="basket-area">Delivery Area (Delhi / NCR)</label>
                <input type="text" id="basket-area" placeholder="e.g. Vasant Kunj" />
              </div>
            </div>

            <div class="form-field">
              <label for="basket-notes">Notes &amp; Customisation</label>
              <textarea id="basket-notes" rows="2" placeholder="Less sweet, birthday topper, gift box message, custom weight..."></textarea>
            </div>
          </div>

          <section class="basket-upsell" id="basket-upsell" hidden aria-label="Pairs well together">
            <div class="basket-upsell-head">
              <span class="eyebrow">Pairs Well Together</span>
              <span class="basket-upsell-note">Complete your box</span>
            </div>
            <div class="basket-upsell-list" id="basket-upsell-list"></div>
          </section>
        </div>

        <div class="basket-drawer-footer" id="basket-drawer-footer">
          <div class="basket-delivery-promo" id="basket-delivery-promo">Delivery charges subsidized up to ₹150 on orders of ₹1,199+</div>
          <div class="basket-total-row" id="basket-total-row">
            <span class="basket-total-label" id="basket-total-label">Pre-Order Summary</span>
            <strong class="basket-total-value" id="basket-total-value">Pricing confirmed on WhatsApp</strong>
          </div>
          <p class="basket-total-sub" id="basket-total-sub" hidden></p>

          <a href="#"
             id="basket-wa-btn"
             class="btn btn-whatsapp btn-block"
             target="_blank"
             rel="noopener noreferrer">
            <span class="wa-icon" aria-hidden="true"></span>
            Send Order to WhatsApp
          </a>

          <div class="basket-footer-links">
            <button type="button" class="basket-text-btn" id="basket-continue-btn">+ Continue Browsing</button>
            <button type="button" class="basket-text-btn is-muted" id="basket-clear-btn">Clear List</button>
          </div>
        </div>
      </aside>
    `;
    while (container.firstElementChild) {
      document.body.appendChild(container.firstElementChild);
    }
  }

  function refreshBasketElements() {
    elements.basketFab = document.getElementById("basket-fab");
    elements.basketFabLabel = document.getElementById("basket-fab-label");
    elements.basketBackdrop = document.getElementById("basket-backdrop");
    elements.basketDrawer = document.getElementById("basket-drawer");
    elements.basketDrawerCount = document.getElementById("basket-drawer-count");
    elements.basketCloseBtn = document.getElementById("basket-close-btn");
    elements.basketItems = document.getElementById("basket-items");
    elements.basketUpsell = document.getElementById("basket-upsell");
    elements.basketUpsellList = document.getElementById("basket-upsell-list");
    elements.basketNotesCard = document.getElementById("basket-notes-card");
    elements.basketDate = document.getElementById("basket-date");
    elements.basketArea = document.getElementById("basket-area");
    elements.basketNotes = document.getElementById("basket-notes");
    elements.basketTotalLabel = document.getElementById("basket-total-label");
    elements.basketTotalValue = document.getElementById("basket-total-value");
    elements.basketTotalSub = document.getElementById("basket-total-sub");
    elements.basketDeliveryPromo = document.getElementById("basket-delivery-promo");
    elements.basketWaBtn = document.getElementById("basket-wa-btn");
    elements.basketContinueBtn = document.getElementById("basket-continue-btn");
    elements.basketClearBtn = document.getElementById("basket-clear-btn");
  }

  function buildWhatsAppUrl(number, message) {
    return `https://api.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(message)}`;
  }

  function buildItemOrderMessage(item) {
    if (item.defaultOrderSize && item.defaultOrderPrice) {
      return `Hi Olia Bakes I would like to order Eggless ${item.name} ${item.defaultOrderSize} at INR ${item.defaultOrderPrice}`;
    }
    return `Hi Olia Bakes I would like to preorder Eggless ${item.name} Could you share availability and pricing`;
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

  function getSelectedItemNames() {
    if (!state.data) return [];
    return state.data.items
      .filter((item) => state.basket.has(item.id))
      .map((item) => item.name);
  }

  function formatVariantsHtml(item, config) {
    if (!config.showSizes && !config.showPrices) return "";
    if (!Array.isArray(item.variants) || item.variants.length === 0) return "";

    const pills = item.variants
      .map((variant) => {
        const sizePart = config.showSizes && variant.size ? variant.size : "";
        const pricePart =
          config.showPrices && variant.price !== null && variant.price !== undefined
            ? formatCurrency(variant.price, config)
            : "";

        const label = [sizePart, pricePart].filter(Boolean).join(" · ");
        if (!label) return "";
        const isCustom = /custom/i.test(label);
        const cls = isCustom ? "variant-pill is-custom" : "variant-pill";
        return `<span class="${cls}">${escapeHtml(label)}</span>`;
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
        return `<span class="price-value">${prefix}${escapeHtml(formatCurrency(minPrice, config))}</span>`;
      }
    }
    return `<span class="price-note">${escapeHtml(config.priceHiddenLabel)}</span>`;
  }

  function formatGanacheCardNote(item) {
    if (item.ganacheIncluded) {
      return '<p class="ganache-note">Includes Rich Chocolate Ganache Finish</p>';
    }
    if (!item.ganacheOption) return "";
    return '<p class="ganache-note">Optional Chocolate Ganache Finish Available</p>';
  }

  function renderCard(item, config) {
    const badgeHtml = item.badge
      ? `<span class="card-badge">${escapeHtml(item.badge)}</span>`
      : "";
    const isAdded = state.basket.has(item.id);
    const addBtnClass = isAdded ? "btn-inquiry-toggle is-added" : "btn-inquiry-toggle";
    const addBtnLabel = isAdded ? "Added ✓" : "+ Add";
    const ganacheHtml = formatGanacheCardNote(item);
    const imageNoteHtml = item.imageNote
      ? `<p class="product-card-caption">${escapeHtml(item.imageNote)}</p>`
      : "";

    const detailHref = `${BASE_PATH}bakes/${encodeURIComponent(item.id)}/`;

    return `
      <article class="product-card">
        <a href="${detailHref}" class="product-media" aria-label="View ${escapeHtml(item.name)} details">
          <img src="${escapeHtml(resolveAssetPath(item.image))}" alt="Eggless ${escapeHtml(item.name)} — Olia Bakes Delhi" loading="lazy" decoding="async" />
          ${badgeHtml}
        </a>
        ${imageNoteHtml}
        <div class="product-body">
          <div class="product-meta-row">
            <span class="diet-tag">
              <span class="veg-dot" aria-hidden="true"></span>
              100% Eggless
            </span>
            <span class="product-cat-label">${escapeHtml(getCategoryLabel(item.category))}</span>
          </div>
          <h3 class="product-title"><a href="${detailHref}">${escapeHtml(item.name)}</a></h3>
          <p class="product-desc">${escapeHtml(item.description)}</p>
          ${formatVariantsHtml(item, config)}
          ${ganacheHtml}
          <div class="product-footer">
            ${formatFooterPriceHtml(item, config)}
            <div class="card-cta-group">
              <button type="button"
                      class="${addBtnClass}"
                      data-inquiry-id="${escapeHtml(item.id)}"
                      aria-pressed="${isAdded ? "true" : "false"}">
                ${addBtnLabel}
              </button>
            </div>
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
        (item.badge || "").toLowerCase().includes(q) ||
        getCategoryLabel(item.category).toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      elements.menuGrid.innerHTML = "";
      elements.menuEmpty.hidden = false;
      if (elements.menuExpandWrap) elements.menuExpandWrap.hidden = true;
      return;
    }

    elements.menuEmpty.hidden = true;

    const isCompactMobile =
      window.innerWidth <= MOBILE_BREAKPOINT &&
      state.activeCategory === "all" &&
      !q &&
      !state.showAllMobile &&
      filtered.length > MOBILE_INITIAL_MENU_COUNT;

    const visibleItems = isCompactMobile
      ? filtered.slice(0, MOBILE_INITIAL_MENU_COUNT)
      : filtered;

    elements.menuGrid.innerHTML = visibleItems.map((item) => renderCard(item, config)).join("");

    if (elements.menuExpandWrap && elements.menuExpandBtn) {
      if (isCompactMobile) {
        const remaining = filtered.length - MOBILE_INITIAL_MENU_COUNT;
        elements.menuExpandBtn.textContent = `Show All ${filtered.length} Bakes (+${remaining} More)`;
        elements.menuExpandWrap.hidden = false;
      } else {
        elements.menuExpandWrap.hidden = true;
      }
    }
  }

  function getDefaultVariantIndex(item) {
    if (!Array.isArray(item.variants) || item.variants.length === 0) return 0;
    if (item.defaultOrderSize) {
      const idx = item.variants.findIndex(
        (v) => v.size.toLowerCase() === item.defaultOrderSize.toLowerCase()
      );
      if (idx >= 0) return idx;
    }
    return 0;
  }

  function getVariantGanachePrice(item, variant) {
    if (variant && typeof variant.ganachePrice === "number" && !Number.isNaN(variant.ganachePrice)) {
      return variant.ganachePrice;
    }
    if (typeof item.ganachePrice === "number" && !Number.isNaN(item.ganachePrice)) {
      return item.ganachePrice;
    }
    return null;
  }

  function formatCurrency(amount, config) {
    const sym = config?.currencySymbol || "₹";
    return `${sym}${Number(amount).toLocaleString("en-IN")}`;
  }

  /** Computes item subtotals and basket running totals from current selections & showPrices flag. */
  function computeBasketSummary() {
    const config = state.data?.config || {};
    const items = state.data?.items || [];
    const showPrices = Boolean(config.showPrices);
    const lines = [];
    let totalQty = 0;
    let subtotal = 0;
    let hasPricedItems = false;
    let hasUnpricedItems = false;

    state.basket.forEach((entry) => {
      const item = items.find((it) => it.id === entry.itemId);
      if (!item) return;

      const variants = Array.isArray(item.variants) ? item.variants : [];
      const variant = variants[entry.variantIndex] || variants[0] || { size: "Standard", price: null };
      const isCustomVariant = /custom/i.test(variant.size || "");
      const canGanache = Boolean(item.ganacheOption && !isCustomVariant);
      const ganacheSelected = Boolean(entry.ganache && canGanache);

      const basePrice =
        showPrices && typeof variant.price === "number" && !Number.isNaN(variant.price)
          ? variant.price
          : null;
      const ganacheRate = ganacheSelected ? getVariantGanachePrice(item, variant) : 0;
      const missingGanacheRate = ganacheSelected && ganacheRate === null;

      let lineTotal = null;
      if (basePrice !== null && !missingGanacheRate) {
        lineTotal = (basePrice + (ganacheRate || 0)) * entry.qty;
        subtotal += lineTotal;
        hasPricedItems = true;
      } else {
        hasUnpricedItems = true;
      }

      totalQty += entry.qty;
      lines.push({
        item,
        entry,
        variants,
        variant,
        isCustomVariant,
        canGanache,
        ganacheSelected,
        basePrice,
        ganacheRate,
        lineTotal
      });
    });

    return { config, showPrices, lines, totalQty, subtotal, hasPricedItems, hasUnpricedItems };
  }

  function toIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatDisplayDate(raw) {
    if (!raw) return "";
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function getSelectedDateText(inputEl) {
    if (!inputEl) return "";
    return formatDisplayDate(inputEl.dataset.isoDate || inputEl.value.trim());
  }

  function initDatePickers() {
    const inputs = Array.from(document.querySelectorAll("[data-date-picker]"));
    if (inputs.length === 0) return;

    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let activePopover = null;
    let activeInput = null;

    function closeActivePicker() {
      if (activePopover) {
        activePopover.remove();
        activePopover = null;
      }
      if (activeInput) {
        activeInput.setAttribute("aria-expanded", "false");
        activeInput = null;
      }
    }

    function setPickerDate(inputEl, isoValue) {
      inputEl.dataset.isoDate = isoValue || "";
      inputEl.value = isoValue ? formatDisplayDate(isoValue) : "";
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function renderPopover(inputEl, viewYear, viewMonth) {
      const wrap = inputEl.closest(".date-input-wrap");
      if (!wrap) return;
      if (activePopover) activePopover.remove();

      const popover = document.createElement("div");
      popover.className = "date-popover";
      popover.setAttribute("role", "dialog");
      popover.setAttribute("aria-label", "Choose preferred date");

      const firstDay = new Date(viewYear, viewMonth, 1);
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const leadingBlanks = (firstDay.getDay() + 6) % 7; // Monday-first calendar
      const monthTitle = firstDay.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      const canGoPrev =
        viewYear > todayMidnight.getFullYear() ||
        (viewYear === todayMidnight.getFullYear() && viewMonth > todayMidnight.getMonth());

      const tomorrow = new Date(todayMidnight);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const twoDays = new Date(todayMidnight);
      twoDays.setDate(twoDays.getDate() + 2);

      const selectedIso = inputEl.dataset.isoDate || "";
      const todayIso = toIsoDate(todayMidnight);
      const dayCells = [];
      for (let b = 0; b < leadingBlanks; b += 1) {
        dayCells.push("<span></span>");
      }
      for (let day = 1; day <= daysInMonth; day += 1) {
        const cellDate = new Date(viewYear, viewMonth, day);
        const iso = toIsoDate(cellDate);
        const disabled = cellDate < todayMidnight ? " disabled" : "";
        const classes = ["date-day-btn"];
        if (iso === todayIso) classes.push("is-today");
        if (iso === selectedIso) classes.push("is-selected");
        dayCells.push(
          `<button type="button" class="${classes.join(" ")}" data-cal-date="${iso}"${disabled}>${day}</button>`
        );
      }

      popover.innerHTML = `
        <div class="date-quick-row">
          <button type="button" class="date-quick-btn" data-cal-date="${toIsoDate(tomorrow)}">Tomorrow</button>
          <button type="button" class="date-quick-btn" data-cal-date="${toIsoDate(twoDays)}">In 2 Days</button>
          <button type="button" class="date-quick-btn" data-cal-clear>Clear</button>
        </div>
        <div class="date-cal-head">
          <button type="button" class="date-nav-btn" data-cal-nav="-1" aria-label="Previous month"${canGoPrev ? "" : " disabled"}>‹</button>
          <span class="date-cal-title">${escapeHtml(monthTitle)}</span>
          <button type="button" class="date-nav-btn" data-cal-nav="1" aria-label="Next month">›</button>
        </div>
        <div class="date-cal-weekdays">
          <span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>
        </div>
        <div class="date-cal-grid">${dayCells.join("")}</div>
      `;

      const rect = wrap.getBoundingClientRect();
      document.body.appendChild(popover);
      const popWidth = popover.offsetWidth || 286;
      const popHeight = popover.offsetHeight || 310;
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - popWidth - 12));
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const top =
        spaceBelow >= popHeight || spaceBelow >= spaceAbove
          ? Math.min(rect.bottom + 6, window.innerHeight - popHeight - 12)
          : Math.max(12, rect.top - popHeight - 6);
      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;

      popover.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const dateBtn = ev.target.closest("[data-cal-date]");
        if (dateBtn) {
          setPickerDate(inputEl, dateBtn.getAttribute("data-cal-date"));
          closeActivePicker();
          return;
        }
        if (ev.target.closest("[data-cal-clear]")) {
          setPickerDate(inputEl, "");
          closeActivePicker();
          return;
        }
        const navBtn = ev.target.closest("[data-cal-nav]");
        if (navBtn) {
          const delta = Number(navBtn.getAttribute("data-cal-nav")) || 0;
          const next = new Date(viewYear, viewMonth + delta, 1);
          renderPopover(inputEl, next.getFullYear(), next.getMonth());
        }
      });

      activePopover = popover;
      activeInput = inputEl;
      inputEl.setAttribute("aria-expanded", "true");
    }

    inputs.forEach((inputEl) => {
      const wrap = inputEl.closest(".date-input-wrap");
      if (!wrap) return;
      inputEl.setAttribute("aria-haspopup", "dialog");
      inputEl.setAttribute("aria-expanded", "false");

      wrap.addEventListener("click", (ev) => {
        if (ev.target.closest(".date-popover")) return;
        ev.stopPropagation();
        if (activeInput === inputEl) {
          closeActivePicker();
          return;
        }
        const seed = inputEl.dataset.isoDate ? new Date(`${inputEl.dataset.isoDate}T00:00:00`) : todayMidnight;
        const base = Number.isNaN(seed.getTime()) ? todayMidnight : seed;
        renderPopover(inputEl, base.getFullYear(), base.getMonth());
      });
    });

    document.addEventListener("click", (ev) => {
      if (activePopover && !ev.target.closest(".date-input-wrap") && !ev.target.closest(".date-popover")) {
        closeActivePicker();
      }
    });

    const drawerBody = elements.basketDrawer?.querySelector(".basket-drawer-body");
    if (drawerBody) {
      drawerBody.addEventListener("scroll", closeActivePicker);
    }
    window.addEventListener("resize", closeActivePicker);
    state.closeDatePicker = closeActivePicker;

    document.addEventListener(
      "keydown",
      (ev) => {
        if (ev.key === "Escape" && activePopover) {
          ev.stopPropagation();
          closeActivePicker();
        }
      },
      true
    );
  }

  function buildBasketWhatsAppMessage(summary) {
    const { config, showPrices, lines, totalQty, subtotal, hasPricedItems, hasUnpricedItems } = summary;
    const itemLines = lines.map((line, index) => {
      const num = index + 1;
      const base = `${num}. *${line.item.name}* — ${line.variant.size} × ${line.entry.qty}`;
      const priceSuffix = showPrices && line.lineTotal !== null ? ` = ${formatCurrency(line.lineTotal, config)}` : "";
      if (line.ganacheSelected) {
        return `${base}${priceSuffix}\n   + Chocolate Ganache Finish`;
      }
      return `${base}${priceSuffix}`;
    });

    const sections = [
      "Hi Olia Bakes! I'd like to pre-order:",
      "",
      `*Selected Bakes (${totalQty}):*`,
      ...itemLines
    ];

    const dateVal = getSelectedDateText(elements.basketDate);
    const areaVal = elements.basketArea?.value.trim();
    const notesVal = elements.basketNotes?.value.trim();
    const detailLines = [];
    if (dateVal) detailLines.push(`• Preferred Date: ${dateVal}`);
    if (areaVal) detailLines.push(`• Delivery Area: ${areaVal}`);
    if (notesVal) detailLines.push(`• Notes: ${notesVal}`);

    if (detailLines.length > 0) {
      sections.push("", "*Delivery & Notes:*", ...detailLines);
    }

    if (showPrices && hasPricedItems) {
      const totalValue = hasUnpricedItems
        ? `${formatCurrency(subtotal, config)} + custom/quoted items`
        : formatCurrency(subtotal, config);
      sections.push("", `*Estimated Total:* ${totalValue}`);
      const freeThreshold = Number(config.freeDeliveryThreshold) || 1199;
      const freeCap = Number(config.freeDeliveryCap) || 150;
      if (subtotal >= freeThreshold) {
        sections.push(`• Delivery Promo: Delivery charges subsidized up to ${formatCurrency(freeCap, config)} (orders of ${formatCurrency(freeThreshold, config)}+)`);
      }
    }

    sections.push(
      "",
      showPrices && hasPricedItems
        ? "Please confirm slot availability & final total."
        : "Please confirm slot availability & pricing."
    );
    return sections.join("\n");
  }

  function syncInquiryCardButtons() {
    document.querySelectorAll("[data-inquiry-id], [data-detail-add]").forEach((btn) => {
      const id = btn.getAttribute("data-inquiry-id") || btn.getAttribute("data-detail-add");
      const added = state.basket.has(id);
      btn.classList.toggle("is-added", added);
      btn.setAttribute("aria-pressed", added ? "true" : "false");
      btn.textContent = added ? "Added ✓" : "+ Add";
    });
  }

  function updateBasketWhatsAppLink(summary) {
    if (!elements.basketWaBtn) return;
    const number = summary.config.whatsappNumber || "917889113434";
    const msg = buildBasketWhatsAppMessage(summary);
    elements.basketWaBtn.setAttribute("href", buildWhatsAppUrl(number, msg));
    elements.basketWaBtn.setAttribute(
      "data-basket-items",
      summary.lines.map((l) => `${l.entry.qty}x ${l.item.name}`).join(", ")
    );
  }

  function renderBasketDrawer() {
    const summary = computeBasketSummary();
    const { config, showPrices, lines, totalQty, subtotal, hasPricedItems, hasUnpricedItems } = summary;

    if (elements.basketDrawerCount) {
      elements.basketDrawerCount.textContent = String(totalQty);
    }

    if (elements.basketFab && elements.basketFabLabel) {
      if (totalQty === 0) {
        elements.basketFab.hidden = true;
      } else {
        elements.basketFab.hidden = false;
        const unitLabel = totalQty === 1 ? "1 Bake" : `${totalQty} Bakes`;
        elements.basketFabLabel.textContent =
          showPrices && hasPricedItems
            ? `${unitLabel} · ${formatCurrency(subtotal, config)}`
            : `${unitLabel} · View List`;
      }
    }

    if (elements.basketDeliveryPromo) {
      const freeThreshold = Number(config.freeDeliveryThreshold) || 1199;
      const freeCap = Number(config.freeDeliveryCap) || 150;
      const baseNote = `Delivery charges subsidized up to ${formatCurrency(freeCap, config)} on orders of ${formatCurrency(freeThreshold, config)}+`;
      if (lines.length > 0 && showPrices && hasPricedItems && subtotal >= freeThreshold) {
        elements.basketDeliveryPromo.textContent = `✓ ${baseNote}`;
        elements.basketDeliveryPromo.classList.add("is-unlocked");
      } else {
        elements.basketDeliveryPromo.textContent = baseNote;
        elements.basketDeliveryPromo.classList.remove("is-unlocked");
      }
    }

    if (!elements.basketItems) return;

    if (lines.length === 0) {
      elements.basketItems.innerHTML =
        '<div class="basket-empty">No bakes added yet. Tap <strong>+ Add</strong> on any menu card to build your inquiry list.</div>';
      if (elements.basketUpsell) elements.basketUpsell.hidden = true;
      if (elements.basketNotesCard) elements.basketNotesCard.hidden = true;
      if (elements.basketTotalLabel) elements.basketTotalLabel.textContent = "Pre-Order Summary";
      if (elements.basketTotalValue) elements.basketTotalValue.textContent = "Add items to begin";
      if (elements.basketTotalSub) elements.basketTotalSub.hidden = true;
      if (elements.basketWaBtn) {
        elements.basketWaBtn.setAttribute("href", `${BASE_PATH}#menu`);
        elements.basketWaBtn.removeAttribute("data-basket-items");
      }
      return;
    }

    if (elements.basketNotesCard) elements.basketNotesCard.hidden = false;

    elements.basketItems.innerHTML = lines
      .map((line) => {
        const { item, entry, variants, canGanache, ganacheSelected, lineTotal } = line;
        const sizeButtons = variants
          .map((v, idx) => {
            const active = idx === entry.variantIndex ? " is-active" : "";
            const priceLabel =
              showPrices && typeof v.price === "number" && !Number.isNaN(v.price)
                ? ` · ${formatCurrency(v.price, config)}`
                : "";
            return `<button type="button" class="basket-size-btn${active}" data-basket-size="${idx}">${escapeHtml(v.size)}${escapeHtml(priceLabel)}</button>`;
          })
          .join("");

        let ganacheHtml = "";
        if (item.ganacheIncluded) {
          ganacheHtml = '<span class="basket-ganache-included">Includes Chocolate Ganache Finish</span>';
        } else if (canGanache) {
          const gRate = getVariantGanachePrice(item, line.variant);
          const gSuffix =
            showPrices && gRate !== null
              ? ` <span class="price-nowrap">(+${escapeHtml(formatCurrency(gRate, config))})</span>`
              : "";
          ganacheHtml = `
            <label class="basket-ganache-opt">
              <input type="checkbox" data-basket-ganache ${ganacheSelected ? "checked" : ""} />
              <span>Chocolate Ganache Finish${gSuffix}</span>
            </label>`;
        }

        const priceText =
          showPrices && lineTotal !== null
            ? `<span class="basket-line-price">${formatCurrency(lineTotal, config)}</span>`
            : `<span class="basket-line-price is-note">${showPrices ? "Quoted on WhatsApp" : "Price on WhatsApp"}</span>`;

        return `
          <article class="basket-item" data-basket-item-id="${escapeHtml(item.id)}">
            <img src="${escapeHtml(resolveAssetPath(item.image))}" alt="${escapeHtml(item.name)}" class="basket-item-img" />
            <div class="basket-item-main">
              <div class="basket-item-top">
                <h3 class="basket-item-title">${escapeHtml(item.name)}</h3>
                <button type="button" class="basket-remove-btn" data-basket-remove aria-label="Remove ${escapeHtml(item.name)}">×</button>
              </div>
              <div class="basket-size-pills">${sizeButtons}</div>
              ${ganacheHtml}
              <div class="basket-item-bottom">
                <div class="basket-qty-ctrl" aria-label="Quantity for ${escapeHtml(item.name)}">
                  <button type="button" class="basket-qty-btn" data-basket-qty="-1" aria-label="Decrease quantity">−</button>
                  <span class="basket-qty-val">${entry.qty}</span>
                  <button type="button" class="basket-qty-btn" data-basket-qty="1" aria-label="Increase quantity">+</button>
                </div>
                ${priceText}
              </div>
            </div>
          </article>`;
      })
      .join("");

    if (elements.basketTotalLabel && elements.basketTotalValue && elements.basketTotalSub) {
      if (showPrices && hasPricedItems) {
        elements.basketTotalLabel.textContent = "Estimated Total";
        elements.basketTotalValue.textContent = hasUnpricedItems
          ? `${formatCurrency(subtotal, config)} + custom quote`
          : formatCurrency(subtotal, config);
        elements.basketTotalSub.textContent =
          subtotal >= (Number(config.freeDeliveryThreshold) || 1199)
            ? `Remaining courier fare (if over ${formatCurrency(Number(config.freeDeliveryCap) || 150, config)}) quoted by Delhi/NCR pin code on WhatsApp.`
            : "Delivery charges quoted by Delhi/NCR pin code on WhatsApp.";
        elements.basketTotalSub.hidden = false;
      } else {
        elements.basketTotalLabel.textContent = `${totalQty === 1 ? "1 Bake" : `${totalQty} Bakes`} Selected`;
        elements.basketTotalValue.textContent = "Confirmed on WhatsApp";
        elements.basketTotalSub.hidden = true;
      }
    }

    updateBasketWhatsAppLink(summary);
    renderBasketUpsells(summary);
  }

  function getRecommendedPairings(maxCount = 3) {
    if (!state.data || state.basket.size === 0) return [];
    const items = state.data.items || [];
    const pairings = state.data.config?.drawerPairings || {};
    const byId = new Map(items.map((it) => [it.id, it]));
    const candidates = [];
    const seen = new Set();

    function enqueue(id) {
      if (!id || state.basket.has(id) || seen.has(id) || !byId.has(id)) return;
      seen.add(id);
      candidates.push(byId.get(id));
    }

    state.basket.forEach((entry) => {
      const baseItem = byId.get(entry.itemId);
      if (!baseItem) return;
      if (Array.isArray(baseItem.pairsWith)) baseItem.pairsWith.forEach(enqueue);
      const catList = pairings[baseItem.category];
      if (Array.isArray(catList)) catList.forEach(enqueue);
    });

    if (Array.isArray(pairings.default)) {
      pairings.default.forEach(enqueue);
    }
    items.forEach((it) => enqueue(it.id));

    return candidates.slice(0, maxCount);
  }

  function renderBasketUpsells(summary) {
    if (!elements.basketUpsell || !elements.basketUpsellList) return;
    const { config, showPrices } = summary;
    const suggestions = getRecommendedPairings(3);

    if (suggestions.length === 0) {
      elements.basketUpsell.hidden = true;
      elements.basketUpsellList.innerHTML = "";
      return;
    }

    elements.basketUpsell.hidden = false;
    elements.basketUpsellList.innerHTML = suggestions
      .map((item) => {
        const defIdx = getDefaultVariantIndex(item);
        const defVariant = item.variants?.[defIdx] || item.variants?.[0];
        const sizeLabel = defVariant?.size || "Pre-Order";
        const priceLabel =
          showPrices && typeof defVariant?.price === "number" && !Number.isNaN(defVariant.price)
            ? ` · ${formatCurrency(defVariant.price, config)}`
            : "";
        return `
          <div class="basket-upsell-row">
            <img src="${escapeHtml(resolveAssetPath(item.image))}" alt="${escapeHtml(item.name)}" class="basket-upsell-img" loading="lazy" />
            <div class="basket-upsell-info">
              <p class="basket-upsell-title">${escapeHtml(item.name)}</p>
              <span class="basket-upsell-meta">${escapeHtml(sizeLabel)}${escapeHtml(priceLabel)}</span>
            </div>
            <button type="button" class="basket-upsell-btn" data-upsell-add="${escapeHtml(item.id)}">+ Add</button>
          </div>`;
      })
      .join("");
  }

  function saveBasketState() {
    try {
      const payload = {
        items: Array.from(state.basket.values()),
        hasAutoOpenedDrawer: state.hasAutoOpenedDrawer,
        dateIso: elements.basketDate?.dataset.isoDate || "",
        area: elements.basketArea?.value || "",
        notes: elements.basketNotes?.value || ""
      };
      localStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  function loadSavedBasket() {
    if (!state.data?.items) return;
    let saved = null;
    try {
      const raw = localStorage.getItem(BASKET_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = null;
    }
    if (!saved || typeof saved !== "object") return;

    const byId = new Map(state.data.items.map((it) => [it.id, it]));
    state.basket.clear();
    if (Array.isArray(saved.items)) {
      saved.items.forEach((entry) => {
        if (!entry || !entry.itemId || !byId.has(entry.itemId)) return;
        const item = byId.get(entry.itemId);
        const variants = Array.isArray(item.variants) ? item.variants : [];
        const maxIdx = Math.max(0, variants.length - 1);
        const variantIndex = Math.max(0, Math.min(maxIdx, Number(entry.variantIndex) || 0));
        const chosenVariant = variants[variantIndex];
        const canGanache = Boolean(item.ganacheOption && !/custom/i.test(chosenVariant?.size || ""));
        state.basket.set(item.id, {
          itemId: item.id,
          variantIndex,
          ganache: canGanache ? Boolean(entry.ganache) : false,
          qty: Math.max(1, Number(entry.qty) || 1)
        });
      });
    }

    if (typeof saved.hasAutoOpenedDrawer === "boolean") {
      state.hasAutoOpenedDrawer = saved.hasAutoOpenedDrawer;
    }
    if (elements.basketDate && saved.dateIso) {
      elements.basketDate.dataset.isoDate = saved.dateIso;
      elements.basketDate.value = formatDisplayDate(saved.dateIso);
    }
    if (elements.basketArea && typeof saved.area === "string" && !elements.basketArea.value) {
      elements.basketArea.value = saved.area;
    }
    if (elements.basketNotes && typeof saved.notes === "string" && !elements.basketNotes.value) {
      elements.basketNotes.value = saved.notes;
    }
  }

  function getDetailItem() {
    if (!detailState.itemId || !state.data?.items) return null;
    return state.data.items.find((it) => it.id === detailState.itemId) || null;
  }

  function syncDetailSelectionFromBasket() {
    const item = getDetailItem();
    if (!item) return;
    const entry = state.basket.get(item.id);
    if (entry) {
      detailState.variantIndex = entry.variantIndex;
      detailState.ganache = Boolean(entry.ganache);
    } else if (!detailState.userSelected) {
      detailState.variantIndex = getDefaultVariantIndex(item);
      detailState.ganache = false;
    }
  }

  function renderProductDetailControls() {
    const item = getDetailItem();
    if (!item || !elements.detailSection) return;
    const config = state.data?.config || {};
    const variants = Array.isArray(item.variants) ? item.variants : [];
    const maxIdx = Math.max(0, variants.length - 1);
    detailState.variantIndex = Math.max(0, Math.min(maxIdx, detailState.variantIndex));
    const variant = variants[detailState.variantIndex] || variants[0] || { size: "Standard", price: null };
    const isCustom = /custom/i.test(variant.size || "");
    const canGanache = Boolean(item.ganacheOption && !isCustom);
    if (!canGanache) {
      detailState.ganache = false;
    }

    if (elements.detailVariants) {
      elements.detailVariants.querySelectorAll("[data-detail-size]").forEach((btn) => {
        const idx = Number(btn.getAttribute("data-detail-size"));
        const isActive = idx === detailState.variantIndex;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    }

    if (elements.detailGanacheOpt && elements.detailGanacheCheckbox && elements.detailGanacheLabel) {
      if (!canGanache) {
        elements.detailGanacheOpt.hidden = true;
        elements.detailGanacheCheckbox.checked = false;
      } else {
        elements.detailGanacheOpt.hidden = false;
        elements.detailGanacheCheckbox.checked = detailState.ganache;
        const gRate = getVariantGanachePrice(item, variant);
        const suffix =
          config.showPrices && gRate !== null
            ? ` <span class="price-nowrap">(+${escapeHtml(formatCurrency(gRate, config))})</span>`
            : "";
        elements.detailGanacheLabel.innerHTML = `Add Chocolate Ganache Finish${suffix}`;
      }
    }

    if (elements.detailPrice) {
      if (!config.showPrices) {
        elements.detailPrice.textContent = config.priceHiddenLabel || "Price on WhatsApp";
      } else if (typeof variant.price === "number" && !Number.isNaN(variant.price)) {
        const gRate = detailState.ganache && canGanache ? (getVariantGanachePrice(item, variant) || 0) : 0;
        elements.detailPrice.textContent = formatCurrency(variant.price + gRate, config);
      } else {
        elements.detailPrice.textContent = "Custom Quote on WhatsApp";
      }
    }
  }

  function addBasketItem(itemId, options = {}) {
    if (!itemId || !state.data) return false;
    const item = state.data.items.find((it) => it.id === itemId);
    if (!item || state.basket.has(itemId)) return false;

    const variants = Array.isArray(item.variants) ? item.variants : [];
    const maxIdx = Math.max(0, variants.length - 1);
    const chosenIdx =
      typeof options.variantIndex === "number"
        ? Math.max(0, Math.min(maxIdx, options.variantIndex))
        : getDefaultVariantIndex(item);
    const chosenVariant = variants[chosenIdx];
    const canGanache = Boolean(item.ganacheOption && !/custom/i.test(chosenVariant?.size || ""));

    state.basket.set(itemId, {
      itemId,
      variantIndex: chosenIdx,
      ganache: canGanache ? Boolean(options.ganache) : false,
      qty: 1
    });
    syncBasketUI();
    return true;
  }

  function syncBasketUI() {
    saveBasketState();
    syncInquiryCardButtons();
    syncDetailSelectionFromBasket();
    renderProductDetailControls();
    renderBasketDrawer();
  }

  function openBasketDrawer() {
    if (!elements.basketDrawer || !elements.basketBackdrop) return;
    renderBasketDrawer();
    elements.basketBackdrop.hidden = false;
    elements.basketDrawer.hidden = false;
    // Allow hidden removal to flush before adding slide-in transition class
    window.requestAnimationFrame(() => {
      elements.basketBackdrop.classList.add("is-open");
      elements.basketDrawer.classList.add("is-open");
    });
    elements.basketDrawer.setAttribute("aria-hidden", "false");
    if (elements.basketFab) elements.basketFab.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    state.isDrawerOpen = true;
  }

  function closeBasketDrawer() {
    if (!elements.basketDrawer || !elements.basketBackdrop || !state.isDrawerOpen) return;
    if (typeof state.closeDatePicker === "function") state.closeDatePicker();
    elements.basketBackdrop.classList.remove("is-open");
    elements.basketDrawer.classList.remove("is-open");
    elements.basketDrawer.setAttribute("aria-hidden", "true");
    if (elements.basketFab) elements.basketFab.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    state.isDrawerOpen = false;
    window.setTimeout(() => {
      if (!state.isDrawerOpen) {
        elements.basketBackdrop.hidden = true;
        elements.basketDrawer.hidden = true;
      }
    }, 260);
  }

  function clearBasket() {
    state.basket.clear();
    syncBasketUI();
    closeBasketDrawer();
  }

  function toggleInquiryItem(itemId, options = {}) {
    if (!itemId || !state.data) return;
    if (state.basket.has(itemId)) {
      state.basket.delete(itemId);
      syncBasketUI();
      return;
    }

    if (addBasketItem(itemId, options) && !state.hasAutoOpenedDrawer) {
      state.hasAutoOpenedDrawer = true;
      saveBasketState();
      openBasketDrawer();
    }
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

    if (elements.reviewsSummaryText) {
      elements.reviewsSummaryText.textContent = `${config.source || "Google Business Profile"} · ${avg} ★`;
    }
    if (elements.heroRatingLabel) {
      elements.heroRatingLabel.textContent = `${avg} on Google`;
    }
    if (elements.reviewsViewAllBtn) {
      elements.reviewsViewAllBtn.textContent = `Show All ${total} Reviews on Google →`;
      if (config.googleMapsUrl) {
        elements.reviewsViewAllBtn.setAttribute("href", config.googleMapsUrl);
      }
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

  const slideshowCtrl = {
    goToSlide: null,
    timerId: null
  };

  function getSlideshowControls() {
    if (!elements.slideshow) return { slides: [], dots: [] };
    return {
      slides: Array.from(elements.slideshow.querySelectorAll(".hero-slide")),
      dots: Array.from(elements.slideshow.querySelectorAll(".slide-dot")),
      counter: elements.slideshow.querySelector(".slide-counter")
    };
  }

  function renderSlideshowIndicators(slideCount, dotsContainer) {
    if (!dotsContainer) return;
    if (slideCount > 8) {
      dotsContainer.setAttribute("role", "status");
      dotsContainer.innerHTML = `<span class="slide-counter">${state.activeSlide + 1} / ${slideCount}</span>`;
      return;
    }
    dotsContainer.setAttribute("role", "tablist");
    dotsContainer.innerHTML = Array.from({ length: slideCount }, (_, i) => {
      const active = i === state.activeSlide;
      return `<button type="button" class="slide-dot${active ? " is-active" : ""}" aria-label="Slide ${i + 1}" aria-selected="${active ? "true" : "false"}"></button>`;
    }).join("");
  }

  function syncSlideshowFromMenu(items) {
    if (!elements.slideshow || !Array.isArray(items) || items.length === 0) return;
    const track = elements.slideshow.querySelector(".slideshow-track");
    const dotsContainer = elements.slideshow.querySelector(".slide-dots");
    if (!track) return;

    // Prioritize lead showcase + newly added Plum Cakes, then auto-append every unique menu image
    const priorityIds = ["chocolate-swirl-bundt", "christmas-plum-cake", "rich-fruity-christmas-plum-cake"];
    const ordered = [
      ...priorityIds.map((id) => items.find((it) => it.id === id)).filter(Boolean),
      ...items.filter((it) => !priorityIds.includes(it.id))
    ];

    const seenImages = new Set();
    const uniqueSlides = [];
    for (const item of ordered) {
      if (!item.image || seenImages.has(item.image)) continue;
      seenImages.add(item.image);
      uniqueSlides.push(item);
    }
    if (uniqueSlides.length === 0) return;

    const currentCaption = getSlideshowControls().slides[state.activeSlide]?.getAttribute("data-caption");
    track.innerHTML = uniqueSlides
      .map((item, i) => {
        const isFirst = i === 0;
        const imgAttrs = isFirst ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
        return `
          <figure class="hero-slide" data-caption="${escapeHtml(item.name)}" data-href="bakes/${encodeURIComponent(item.id)}/">
            <img src="${escapeHtml(item.image)}"
                 alt="Eggless ${escapeHtml(item.name)} — Olia Bakes Delhi"
                 ${imgAttrs} />
          </figure>
        `;
      })
      .join("");

    const matchedIndex = currentCaption
      ? uniqueSlides.findIndex((it) => it.name === currentCaption)
      : 0;
    state.activeSlide = matchedIndex >= 0 ? matchedIndex : 0;

    renderSlideshowIndicators(uniqueSlides.length, dotsContainer);
    if (slideshowCtrl.goToSlide) {
      slideshowCtrl.goToSlide(state.activeSlide);
    }
  }

  function initSlideshow() {
    if (!elements.slideshow) return;
    const prevBtn = elements.slideshow.querySelector(".slide-prev");
    const nextBtn = elements.slideshow.querySelector(".slide-next");
    const dotsContainer = elements.slideshow.querySelector(".slide-dots");

    function goToSlide(index) {
      const { slides, dots, counter } = getSlideshowControls();
      if (slides.length === 0) return;
      state.activeSlide = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === state.activeSlide);
      });
      dots.forEach((dot, i) => {
        const active = i === state.activeSlide;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (counter) {
        counter.textContent = `${state.activeSlide + 1} / ${slides.length}`;
      }
      const activeSlideEl = slides[state.activeSlide];
      const caption = activeSlideEl?.getAttribute("data-caption");
      const href = activeSlideEl?.getAttribute("data-href");
      if (caption && elements.slideCaption) {
        elements.slideCaption.textContent = `${caption} →`;
      }
      if (href && elements.slideCaption && elements.slideCaption.tagName === "A") {
        elements.slideCaption.setAttribute("href", href);
      }
    }

    slideshowCtrl.goToSlide = goToSlide;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function startAutoplay() {
      const { slides } = getSlideshowControls();
      if (reducedMotion || slideshowCtrl.timerId !== null || slides.length <= 1) return;
      slideshowCtrl.timerId = window.setInterval(() => {
        goToSlide(state.activeSlide + 1);
      }, SLIDE_INTERVAL_MS);
    }

    function stopAutoplay() {
      if (slideshowCtrl.timerId !== null) {
        window.clearInterval(slideshowCtrl.timerId);
        slideshowCtrl.timerId = null;
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        stopAutoplay();
        goToSlide(state.activeSlide - 1);
        startAutoplay();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        stopAutoplay();
        goToSlide(state.activeSlide + 1);
        startAutoplay();
      });
    }

    if (dotsContainer) {
      dotsContainer.addEventListener("click", (e) => {
        const dot = e.target.closest(".slide-dot");
        if (!dot) return;
        const { dots } = getSlideshowControls();
        const idx = dots.indexOf(dot);
        if (idx >= 0) {
          stopAutoplay();
          goToSlide(idx);
          startAutoplay();
        }
      });
    }

    elements.slideshow.addEventListener("mouseenter", stopAutoplay);
    elements.slideshow.addEventListener("mouseleave", startAutoplay);
    elements.slideshow.addEventListener("focusin", stopAutoplay);
    elements.slideshow.addEventListener("focusout", startAutoplay);

    goToSlide(state.activeSlide);
    startAutoplay();
  }

  function buildConciergeMessage() {
    const occasion = document.getElementById("order-occasion")?.value || "Custom / Bulk Pre-Order";
    const item = elements.orderItemInput?.value.trim() || "To be discussed (Custom / Bulk)";
    const dateVal = getSelectedDateText(document.getElementById("order-date"));
    const area = document.getElementById("order-area")?.value.trim() || "New Delhi / NCR";
    const notes = document.getElementById("order-notes")?.value.trim();

    const parts = [
      "Hi Olia Bakes! I'd like a quote for a custom / bulk 100% eggless order:",
      "",
      `*Custom / Bulk Details:*`,
      `• Event / Type: ${occasion}`,
      `• Weight / Qty: ${item}`,
      `• Event Date: ${dateVal || "Flexible / Upcoming"}`,
      `• Location: ${area}`
    ];

    if (notes) {
      parts.push(`• Theme / Notes: ${notes}`);
    }

    parts.push("", "Please share availability, customisation options & pricing.");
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

    if (elements.menuExpandBtn) {
      elements.menuExpandBtn.addEventListener("click", () => {
        state.showAllMobile = true;
        renderMenuGrid();
      });
    }

    document.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-inquiry-id]");
      if (!btn) return;
      toggleInquiryItem(btn.getAttribute("data-inquiry-id"));
    });

    if (elements.basketFab) {
      elements.basketFab.addEventListener("click", openBasketDrawer);
    }
    if (elements.basketBackdrop) {
      elements.basketBackdrop.addEventListener("click", closeBasketDrawer);
    }
    if (elements.basketCloseBtn) {
      elements.basketCloseBtn.addEventListener("click", closeBasketDrawer);
    }
    if (elements.basketContinueBtn) {
      elements.basketContinueBtn.addEventListener("click", closeBasketDrawer);
    }
    if (elements.basketClearBtn) {
      elements.basketClearBtn.addEventListener("click", clearBasket);
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && state.isDrawerOpen) {
        closeBasketDrawer();
      }
    });

    if (elements.basketUpsellList) {
      elements.basketUpsellList.addEventListener("click", (event) => {
        const upsellBtn = event.target.closest("[data-upsell-add]");
        if (!upsellBtn) return;
        addBasketItem(upsellBtn.getAttribute("data-upsell-add"));
      });
    }

    if (elements.basketItems) {
      elements.basketItems.addEventListener("click", (event) => {
        const card = event.target.closest("[data-basket-item-id]");
        if (!card) return;
        const itemId = card.getAttribute("data-basket-item-id");
        const entry = state.basket.get(itemId);
        if (!entry) return;

        if (event.target.closest("[data-basket-remove]")) {
          state.basket.delete(itemId);
          syncBasketUI();
          return;
        }

        const sizeBtn = event.target.closest("[data-basket-size]");
        if (sizeBtn) {
          entry.variantIndex = Number(sizeBtn.getAttribute("data-basket-size")) || 0;
          syncBasketUI();
          return;
        }

        const qtyBtn = event.target.closest("[data-basket-qty]");
        if (qtyBtn) {
          const delta = Number(qtyBtn.getAttribute("data-basket-qty")) || 0;
          const nextQty = entry.qty + delta;
          if (nextQty <= 0) {
            state.basket.delete(itemId);
          } else {
            entry.qty = nextQty;
          }
          syncBasketUI();
        }
      });

      elements.basketItems.addEventListener("change", (event) => {
        const checkbox = event.target.closest("[data-basket-ganache]");
        if (!checkbox) return;
        const card = checkbox.closest("[data-basket-item-id]");
        const entry = card && state.basket.get(card.getAttribute("data-basket-item-id"));
        if (!entry) return;
        entry.ganache = checkbox.checked;
        syncBasketUI();
      });
    }

    [elements.basketDate, elements.basketArea, elements.basketNotes].forEach((field) => {
      if (!field) return;
      field.addEventListener("input", () => {
        saveBasketState();
        updateBasketWhatsAppLink(computeBasketSummary());
      });
    });

    if (elements.detailVariants) {
      elements.detailVariants.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-detail-size]");
        if (!btn) return;
        detailState.userSelected = true;
        detailState.variantIndex = Number(btn.getAttribute("data-detail-size")) || 0;
        const item = getDetailItem();
        const chosen = item?.variants?.[detailState.variantIndex];
        if (!item?.ganacheOption || /custom/i.test(chosen?.size || "")) {
          detailState.ganache = false;
        }
        const entry = detailState.itemId ? state.basket.get(detailState.itemId) : null;
        if (entry) {
          entry.variantIndex = detailState.variantIndex;
          entry.ganache = detailState.ganache;
          syncBasketUI();
        } else {
          renderProductDetailControls();
        }
      });
    }

    if (elements.detailGanacheCheckbox) {
      elements.detailGanacheCheckbox.addEventListener("change", () => {
        detailState.userSelected = true;
        detailState.ganache = elements.detailGanacheCheckbox.checked;
        const entry = detailState.itemId ? state.basket.get(detailState.itemId) : null;
        if (entry) {
          entry.ganache = detailState.ganache;
          syncBasketUI();
        } else {
          renderProductDetailControls();
        }
      });
    }

    if (elements.detailAddBtn) {
      elements.detailAddBtn.addEventListener("click", () => {
        const id = elements.detailAddBtn.getAttribute("data-detail-add");
        if (!id) return;
        toggleInquiryItem(id, {
          variantIndex: detailState.variantIndex,
          ganache: detailState.ganache
        });
      });
    }

    if (elements.copyPhoneBtn) {
      elements.copyPhoneBtn.addEventListener("click", async () => {
        const numberText = state.data?.config?.displayPhone || "+91 78891 13434";
        try {
          await navigator.clipboard.writeText(numberText);
        } catch {
          const temp = document.createElement("textarea");
          temp.value = numberText;
          temp.setAttribute("readonly", "");
          temp.style.position = "absolute";
          temp.style.left = "-9999px";
          document.body.appendChild(temp);
          temp.select();
          document.execCommand("copy");
          document.body.removeChild(temp);
        }
        elements.copyPhoneBtn.textContent = "Copied ✓";
        elements.copyPhoneBtn.classList.add("is-copied");
        window.setTimeout(() => {
          elements.copyPhoneBtn.textContent = "Copy Number";
          elements.copyPhoneBtn.classList.remove("is-copied");
        }, 2000);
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

    document.querySelectorAll('a[href="#top"]').forEach((anchor) => {
      anchor.addEventListener("click", (event) => {
        event.preventDefault();
        if (elements.mobileNav && elements.navToggle && !elements.mobileNav.hidden) {
          elements.navToggle.setAttribute("aria-expanded", "false");
          elements.mobileNav.hidden = true;
        }
        const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
        if (window.location.hash) {
          window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
        }
      });
    });

    let lastCompact = window.innerWidth <= MOBILE_BREAKPOINT;
    window.addEventListener("resize", () => {
      const isCompact = window.innerWidth <= MOBILE_BREAKPOINT;
      if (isCompact !== lastCompact) {
        lastCompact = isCompact;
        renderMenuGrid();
      }
    });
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
      const response = await fetch(`${BASE_PATH}data/menu.json`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.data = await response.json();
      loadSavedBasket();
      syncGlobalWhatsAppLinks(state.data.config);
      syncSlideshowFromMenu(state.data.items);
      renderBestsellers();
      renderCategoryTabs();
      renderMenuGrid();
      syncDetailSelectionFromBasket();
      renderProductDetailControls();
      syncInquiryCardButtons();
      renderBasketDrawer();
    } catch (err) {
      if (elements.menuGrid) {
        elements.menuGrid.innerHTML =
          '<p class="price-note">Menu could not load right now—please message us directly on WhatsApp (+91 78891 13434) for our fresh menu.</p>';
      }
      console.error("Failed to load menu.json:", err);
    }
  }

  async function loadReviews() {
    if (!elements.reviewsList && !elements.heroRatingLabel) return;
    try {
      const response = await fetch(`${BASE_PATH}data/reviews.json`, { cache: "no-store" });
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

  function alignInitialHashTarget() {
    const hash = window.location.hash;
    if (!hash || hash === "#top" || hash.length < 2) return;
    let target = null;
    try {
      target = document.querySelector(hash);
    } catch {
      return;
    }
    if (!target) return;
    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "auto", block: "start" });
    });
  }

  function init() {
    if (elements.yearSpan) {
      elements.yearSpan.textContent = String(new Date().getFullYear());
    }
    if (elements.detailSection) {
      detailState.sectionEl = elements.detailSection;
      detailState.itemId = elements.detailSection.getAttribute("data-product-id") || "";
    }

    let userInteractedBeforeReady = false;
    const markUserInteracted = () => {
      userInteractedBeforeReady = true;
    };
    window.addEventListener("wheel", markUserInteracted, { once: true, passive: true });
    window.addEventListener("touchstart", markUserInteracted, { once: true, passive: true });
    window.addEventListener("keydown", markUserInteracted, { once: true, passive: true });

    ensureBasketDrawerMounted();
    refreshBasketElements();
    initSlideshow();
    initDatePickers();
    updateConciergePreview();
    bindEvents();
    Promise.allSettled([loadMenu(), loadReviews()]).then(() => {
      if (!userInteractedBeforeReady) {
        alignInitialHashTarget();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
