(() => {
  const MOBILE_BREAKPOINT = 768;
  const MOBILE_INITIAL_MENU_COUNT = 6;
  const SLIDE_INTERVAL_MS = 3800;

  const state = {
    data: null,
    reviewsData: null,
    activeCategory: "all",
    searchQuery: "",
    showAllMobile: false,
    inquiryIds: new Set(),
    activeSlide: 0
  };

  const elements = {
    bestsellersGrid: document.getElementById("bestsellers-grid"),
    categoryTabs: document.getElementById("category-tabs"),
    menuGrid: document.getElementById("menu-grid"),
    menuEmpty: document.getElementById("menu-empty"),
    menuExpandWrap: document.getElementById("menu-expand-wrap"),
    menuExpandBtn: document.getElementById("menu-expand-btn"),
    menuSearch: document.getElementById("menu-search"),
    inquiryBar: document.getElementById("inquiry-bar"),
    inquiryCountLabel: document.getElementById("inquiry-count-label"),
    inquiryItemsSummary: document.getElementById("inquiry-items-summary"),
    inquiryWhatsappBtn: document.getElementById("inquiry-whatsapp-btn"),
    inquiryClearBtn: document.getElementById("inquiry-clear-btn"),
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
      .filter((item) => state.inquiryIds.has(item.id))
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
            ? `${config.currencySymbol}${variant.price}`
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
        return `<span class="price-value">${prefix}${escapeHtml(config.currencySymbol)}${minPrice}</span>`;
      }
    }
    return `<span class="price-note">${escapeHtml(config.priceHiddenLabel)}</span>`;
  }

  function renderCard(item, config) {
    const itemMessage = buildItemOrderMessage(item);
    const waHref = buildWhatsAppUrl(config.whatsappNumber, itemMessage);
    const badgeHtml = item.badge
      ? `<span class="card-badge">${escapeHtml(item.badge)}</span>`
      : "";
    const isAdded = state.inquiryIds.has(item.id);
    const addBtnClass = isAdded ? "btn-inquiry-toggle is-added" : "btn-inquiry-toggle";
    const addBtnLabel = isAdded ? "Added ✓" : "+ Add";
    const ganacheHtml = item.ganacheOption
      ? `<p class="ganache-note">Optional Chocolate Ganache Finish Available</p>`
      : "";

    const detailHref = `bakes/${encodeURIComponent(item.id)}/`;

    return `
      <article class="product-card">
        <a href="${detailHref}" class="product-media" aria-label="View ${escapeHtml(item.name)} details">
          <img src="${escapeHtml(item.image)}" alt="Eggless ${escapeHtml(item.name)} — Olia Bakes Delhi" loading="lazy" decoding="async" />
          ${badgeHtml}
        </a>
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
              <a href="${waHref}"
                 class="btn btn-whatsapp btn-sm"
                 target="_blank"
                 rel="noopener noreferrer">
                <span class="wa-icon" aria-hidden="true"></span>
                Order Now
              </a>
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

  function syncInquiryBar() {
    if (!elements.inquiryBar) return;
    const names = getSelectedItemNames();
    const count = names.length;

    if (count === 0) {
      elements.inquiryBar.hidden = true;
      updateConciergePreview();
      return;
    }

    elements.inquiryBar.hidden = false;
    if (elements.inquiryCountLabel) {
      elements.inquiryCountLabel.textContent =
        count === 1 ? "1 bake selected for inquiry:" : `${count} bakes selected for inquiry:`;
    }
    if (elements.inquiryItemsSummary) {
      elements.inquiryItemsSummary.textContent = names.join(" · ");
    }

    const number = state.data?.config?.whatsappNumber || "917889113434";
    const listText = names.map((name) => `• ${name}`).join("\n");
    const msg = `Hi Olia Bakes! I'd like to pre-order these 100% eggless bakes:\n${listText}\n\nPlease share availability, sizes & pricing.`;
    if (elements.inquiryWhatsappBtn) {
      elements.inquiryWhatsappBtn.setAttribute("href", buildWhatsAppUrl(number, msg));
    }

    if (elements.orderItemInput) {
      elements.orderItemInput.value = names.join(", ");
    }
    updateConciergePreview();
  }

  function toggleInquiryItem(itemId) {
    if (!itemId) return;
    if (state.inquiryIds.has(itemId)) {
      state.inquiryIds.delete(itemId);
    } else {
      state.inquiryIds.add(itemId);
    }

    // Update all matching buttons across Bestsellers and Menu grids
    document.querySelectorAll("[data-inquiry-id]").forEach((btn) => {
      const id = btn.getAttribute("data-inquiry-id");
      const added = state.inquiryIds.has(id);
      btn.classList.toggle("is-added", added);
      btn.setAttribute("aria-pressed", added ? "true" : "false");
      btn.textContent = added ? "Added ✓" : "+ Add";
    });

    syncInquiryBar();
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
    const occasion = document.getElementById("order-occasion")?.value || "Pre-Order";
    const item = elements.orderItemInput?.value.trim() || "Assorted Tea Cakes / Muffins";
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

    if (elements.inquiryClearBtn) {
      elements.inquiryClearBtn.addEventListener("click", () => {
        state.inquiryIds.clear();
        if (elements.orderItemInput) elements.orderItemInput.value = "";
        document.querySelectorAll("[data-inquiry-id]").forEach((btn) => {
          btn.classList.remove("is-added");
          btn.setAttribute("aria-pressed", "false");
          btn.textContent = "+ Add";
        });
        syncInquiryBar();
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
      const response = await fetch("data/menu.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.data = await response.json();
      syncGlobalWhatsAppLinks(state.data.config);
      syncSlideshowFromMenu(state.data.items);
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

    initSlideshow();
    updateConciergePreview();
    bindEvents();
    loadMenu();
    loadReviews();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
