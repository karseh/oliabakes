(() => {
  function track(eventName, params = {}) {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, {
        page_path: window.location.pathname,
        ...params
      });
    }
    if (typeof window.clarity === "function") {
      if (params.item_name) {
        window.clarity("set", "last_bake_interest", String(params.item_name));
      }
      window.clarity("event", eventName);
    }
  }

  function getPlacement(el) {
    if (!el || typeof el.closest !== "function") return "page";
    if (el.closest(".site-header")) return "header";
    if (el.closest(".mobile-sticky-bar")) return "mobile_sticky";
    if (el.closest(".hero")) return "hero";
    if (el.closest(".quick-menu-card")) return "quick_menu";
    if (el.closest(".basket-drawer")) return "inquiry_drawer";
    if (el.closest(".inquiry-bar")) return "inquiry_bar";
    if (el.closest(".product-card")) return "menu_card";
    if (el.closest(".product-detail-info")) return "product_detail";
    if (el.closest(".site-footer")) return "footer";
    return "page";
  }

  function extractCakeName(anchor) {
    const basketItems = anchor.getAttribute("data-basket-items");
    if (basketItems) return basketItems.slice(0, 90);

    const cardTitle = anchor.closest(".product-card")?.querySelector(".product-title")?.textContent?.trim();
    if (cardTitle) return cardTitle;

    const detailTitle = document.querySelector(".product-detail-info h1")?.textContent?.trim();
    if (detailTitle) return detailTitle;

    try {
      const url = new URL(anchor.href);
      const txt = decodeURIComponent(url.searchParams.get("text") || "");
      const m = txt.match(/I would like to (?:order|preorder)\s+(?:Eggless\s+)?(.+?)(?:\s+\d+(?:gm|kg)|\s+Box of|\s+at INR|\s+Could|$)/i);
      if (m && m[1]) return m[1].trim();
    } catch {
      // Ignore malformed URLs
    }
    return "General Inquiry";
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const copyBtn = target.closest("#copy-phone-btn");
    if (copyBtn) {
      track("phone_call_click", { action: "copy_number", placement: getPlacement(copyBtn) });
      return;
    }

    const inquiryBtn = target.closest(".btn-inquiry-toggle");
    if (inquiryBtn) {
      const itemId = inquiryBtn.getAttribute("data-inquiry-id") || "";
      const wasAdded = inquiryBtn.classList.contains("is-added");
      track("inquiry_item_toggle", {
        item_id: itemId,
        action: wasAdded ? "remove" : "add"
      });
      return;
    }

    const upsellBtn = target.closest("[data-upsell-add]");
    if (upsellBtn) {
      track("upsell_item_add", {
        item_id: upsellBtn.getAttribute("data-upsell-add") || "",
        placement: "drawer_pairing"
      });
      return;
    }

    const catBtn = target.closest(".cat-tab");
    if (catBtn) {
      track("menu_category_select", {
        category: catBtn.getAttribute("data-category") || "all"
      });
      return;
    }

    const anchor = target.closest("a[href]");
    if (!anchor) return;

    const href = anchor.getAttribute("href") || "";
    const placement = getPlacement(anchor);

    if (/api\.whatsapp\.com|wa\.me/i.test(href)) {
      track("whatsapp_order_click", {
        item_name: extractCakeName(anchor),
        placement
      });
    } else if (/^tel:/i.test(href)) {
      track("phone_call_click", { action: "tel_tap", placement });
    } else if (/instagram\.com/i.test(href)) {
      track("instagram_click", { placement });
    } else if (/maps\.app\.goo\.gl|google\.com\/maps/i.test(href)) {
      track("google_maps_click", {
        link_label: anchor.textContent.trim().slice(0, 50),
        placement
      });
    }
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.id !== "concierge-form") return;
    const item = form.querySelector("#order-item")?.value?.trim() || "Unspecified";
    const occasion = form.querySelector("#order-occasion")?.value?.trim() || "Unspecified";
    track("order_builder_submit", {
      item_name: item.slice(0, 80),
      occasion
    });
  });

  let searchTimer = null;
  document.addEventListener("input", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.id !== "menu-search") return;
    window.clearTimeout(searchTimer);
    const term = input.value.trim();
    if (term.length < 2) return;
    searchTimer = window.setTimeout(() => {
      track("menu_search", { search_term: term.slice(0, 60) });
    }, 700);
  });

  window.oliaTrack = track;
})();
