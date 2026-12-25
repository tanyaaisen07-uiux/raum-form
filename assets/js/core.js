/* Core: state store, layout (header/footer), icons, helpers, prototype controls. */
(function () {
  const { products, designers, CONDITION } = window.RF_DATA;
  const HOUR = 3600 * 1000;
  const RESERVATION_MS = 48 * HOUR;
  const KEY = "rf_state_v1";

  /* ---------- helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = (n) => "€" + Math.round(n).toLocaleString("en-US");
  const qs = (k) => new URLSearchParams(location.search).get(k);
  const byId = (id) => products.find(p => p.id === id);
  const page = document.body.dataset.page || "";

  const ICONS = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    menu: '<path d="M4 8h16M4 16h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    warning: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17v.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M5 19h14"/>',
    filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
  };
  const icon = (name, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;

  /* ---------- store ---------- */
  const DEFAULT = () => ({
    cart: [],                 // product ids (one copy per piece)
    reservation: null,        // { id, expires }
    expiredNotice: null,      // product id whose reservation ended
    soldNotice: null,         // product id sold to another buyer while in cart
    sim: { sold: [], takenByOther: [], payment: "success" },
    firstOrderUsed: false,
    subscribed: false,
    orders: [],
    delivery: { country: "Spain", white: false },
    seller: { submissions: [], overrides: {} }
  });
  let state;
  try { state = Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { state = DEFAULT(); }
  state.sim = Object.assign(DEFAULT().sim, state.sim || {});
  state.seller = Object.assign(DEFAULT().seller, state.seller || {});
  state.delivery = Object.assign(DEFAULT().delivery, state.delivery || {});
  const listeners = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} listeners.forEach(fn => fn(state)); }
  function onChange(fn) { listeners.push(fn); }

  function checkExpiry() {
    const r = state.reservation;
    if (r && Date.now() >= r.expires) {
      state.reservation = null;
      state.expiredNotice = r.id;
      save();
      return true;
    }
    return false;
  }

  /** Effective status of a piece for this visitor. */
  function statusOf(id) {
    const p = byId(id); if (!p) return "unknown";
    if (state.sim.sold.includes(id)) return "sold";
    if (p.status === "sold") return "sold";
    if (p.status === "request") return "request";
    if (state.reservation && state.reservation.id === id && Date.now() < state.reservation.expires) return "reserved-you";
    if (p.status === "reserved" || state.sim.takenByOther.includes(id)) return "reserved";
    return "available";
  }

  const store = {
    get state() { return state; },
    save, onChange, checkExpiry, statusOf,
    inCart: (id) => state.cart.includes(id),
    addToCart(id) {
      if (!state.cart.includes(id)) state.cart.push(id);
      save();
    },
    removeFromCart(id) {
      state.cart = state.cart.filter(x => x !== id);
      if (state.reservation && state.reservation.id === id) state.reservation = null;
      if (state.expiredNotice === id) state.expiredNotice = null;
      if (state.soldNotice === id) state.soldNotice = null;
      save();
    },
    /** Reserve a piece for 48 h. Returns {ok, reason, current}. One active reservation per customer. */
    reserve(id, { replace = false } = {}) {
      checkExpiry();
      const st = statusOf(id);
      if (st !== "available") return { ok: false, reason: st };
      if (state.reservation && state.reservation.id !== id && !replace) return { ok: false, reason: "has-other", current: state.reservation.id };
      state.reservation = { id, expires: Date.now() + RESERVATION_MS };
      if (!state.cart.includes(id)) state.cart.push(id);
      if (state.expiredNotice === id) state.expiredNotice = null;
      save();
      return { ok: true };
    },
    cancelReservation() { state.reservation = null; save(); },
    timeLeft() { return state.reservation ? Math.max(0, state.reservation.expires - Date.now()) : 0; },
    reset() { state = DEFAULT(); save(); }
  };

  function fmtLeft(ms) {
    const m = Math.floor(ms / 60000);
    const h = Math.floor(m / 60);
    const mm = m % 60;
    if (h >= 1) return `${h} h ${String(mm).padStart(2, "0")} min left`;
    if (m >= 1) return `${m} min left`;
    return "less than a minute left";
  }

  /* ---------- pricing ---------- */
  const OFFER_RATE = 0.2, SUB_RATE = 0.15;
  function offerFor(p, rate = OFFER_RATE) { return p && p.offer && p.price ? Math.round(p.price * rate) : 0; }
  /** Best discount we can show before the email is known. kind: first (pending) | sub | null */
  function previewOffer(p) {
    if (!p || !p.offer || !p.price) return { kind: null, rate: 0 };
    if (!state.firstOrderUsed) return { kind: "first", rate: OFFER_RATE, pending: true };
    if (state.subscribed && !state.subCodeUsed) return { kind: "sub", rate: SUB_RATE };
    return { kind: null, rate: 0 };
  }

  /* ---------- crate shipping (illustrative tariffs) ---------- */
  const SHIP = {
    Spain: { base: 120, perKg: 2.5, days: "7 to 10 business days", wg: 90 },
    France: { base: 160, perKg: 3.3, days: "10 to 14 business days", wg: 140 },
    Germany: { base: 180, perKg: 4.5, days: "10 to 14 business days", wg: 140 },
    Switzerland: { base: 220, perKg: 5, days: "12 to 16 business days", wg: 140, customs: true }
  };
  const OTHER_COUNTRY = "Other country";
  const SHIP_COUNTRIES = [...Object.keys(SHIP), OTHER_COUNTRY]; // no tariff for the last one: shipQuote returns null, quote by email
  /** What the buyer pays on delivery, inside and outside the EU */
  const EU_RULE = "Delivery within the EU: VAT is included, nothing to pay on delivery.";
  const OTHER_RULE = "Other EU countries: VAT is included, nothing to pay on delivery. Outside the EU: import VAT is paid on delivery and customs duty may apply; we estimate both in your quote.";
  /** Swiss import VAT: 8.1% on the price plus delivery. No customs duty on furniture since 1 Jan 2024. Estimate only. */
  const SWISS_VAT = 0.081;
  const swissVat = (base) => Math.round(base * SWISS_VAT);
  function shipQuote(p, country) {
    const t = SHIP[country]; if (!t || !p) return null;
    return { price: Math.round((t.base + t.perKg * (p.kg || 30)) / 5) * 5, days: t.days, wg: t.wg, customs: !!t.customs };
  }

  /* ---------- layout ---------- */
  const NAV = [
    ["collection.html", "Collection", "collection"],
    ["designers.html", "Designers", "designers"],
    ["sell.html", "Sell with us", "sell"],
    ["about.html", "About", "about"]
  ];
  function cartCount() { return state.cart.length; }

  function renderHeader() {
    const host = $("#site-header"); if (!host) return;
    const checkout = host.dataset.variant === "checkout";
    const section = document.body.dataset.section || page;
    if (checkout) {
      host.outerHTML = `<header class="header header--checkout"><div class="container header__inner">
        <a class="logo" href="index.html" aria-label="Raum and Form, home">RAUM<span>&amp;</span>FORM</a>
        <div class="header__actions"><a href="cart.html" style="text-decoration:underline">Back to cart</a></div></div></header>`;
      return;
    }
    host.outerHTML = `<header class="header" id="top"><div class="container header__inner">
      <a class="logo" href="index.html" aria-label="Raum and Form, home">RAUM<span>&amp;</span>FORM</a>
      <nav class="nav" aria-label="Main">${NAV.map(([h, l, k]) => `<a href="${h}"${section === k ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
      <div class="header__actions">
        <button type="button" class="header__search" data-open-search>${icon("search", "icon icon--sm")}Search</button>
        <a href="cart.html" data-cart-link>Cart (<span data-cart-count>${cartCount()}</span>)</a>
        <button type="button" class="header__menu-btn" aria-label="Open menu" aria-expanded="false" data-open-menu>${icon("menu")}</button>
      </div></div></header>`;
  }

  function renderFooter() {
    const host = $("#site-footer"); if (!host) return;
    host.outerHTML = `<footer class="footer on-dark"><div class="container">
      <div class="footer__top">
        <div class="footer__brand"><a class="logo" href="index.html">RAUM<span>&amp;</span>FORM</a><p class="caption" style="color:var(--text-inv-2)">Collectible design, 1950 to 1990</p></div>
        <div><h2>Collection</h2><ul>
          <li><a href="collection.html?type=Seating">Seating</a></li><li><a href="collection.html?type=Tables">Tables</a></li>
          <li><a href="collection.html?type=Storage">Storage</a></li><li><a href="collection.html?type=Lighting">Lighting</a></li></ul></div>
        <div><h2>Information</h2><ul>
          <li><a href="about.html">About</a></li><li><a href="about.html#faq-delivery">Delivery and returns</a></li>
          <li><a href="about.html#faq">FAQ</a></li><li><a href="sell.html">Sell with us</a></li>
          <li><a href="seller.html">Seller account (demo)</a></li><li><a href="contact.html">Contact</a></li></ul></div>
        <div class="footer__news">
          <form class="subscribe-form" novalidate>
            <label for="sub-email" class="body-sm" style="display:block">Subscribe and get 15% off your next eligible purchase.</label>
            <div class="subscribe"><input id="sub-email" type="email" autocomplete="email" placeholder="Email address" aria-describedby="sub-msg"><button type="submit">Subscribe</button></div>
            <p class="subscribe-msg" id="sub-msg" role="status" aria-live="polite"></p>
          </form>
        </div>
      </div>
      <div class="footer__bottom"><span>© 2026 Raum &amp; Form · Concept project by Tania Aisen. Products, prices and people are fictional demo data.</span><span><a href="https://www.behance.net/gallery/259323059/Raum-Form-Vintage-Furniture-Marketplace" target="_blank" rel="noopener">Case study on Behance</a> · Design: <a href="https://tanyaaisen07-uiux.github.io/aisen-studio/" target="_blank" rel="noopener">Aisen Studio</a></span></div>
    </div></footer>`;
    const f = $(".subscribe-form");
    if (state.subscribed) $("#sub-msg").textContent = "You're subscribed. Your 15% code applies to your next eligible purchase (demo).";
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("#sub-email"), msg = $("#sub-msg");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(inp.value.trim())) {
        inp.setAttribute("aria-invalid", "true"); msg.classList.add("is-error");
        msg.textContent = "Enter an email address like name@example.com."; inp.focus(); return;
      }
      inp.removeAttribute("aria-invalid"); msg.classList.remove("is-error");
      state.subscribed = true; save();
      msg.textContent = "Thank you. A 15% code for your next eligible purchase is on its way (demo, not combined with other offers).";
      inp.value = "";
    });
  }

  function bindHeader() {
    document.addEventListener("click", (e) => {
      const m = e.target.closest("[data-open-menu]"); if (m) openMenu(m);
      const s = e.target.closest("[data-open-search]"); if (s) openSearch(s);
    });
    onChange(() => $$("[data-cart-count]").forEach(el => el.textContent = cartCount()));
  }

  /* Focus-trapped overlay helper */
  function overlay(html, { onClose, label = "Dialog", returnFocus, cls = "" } = {}) {
    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    const el = wrap.firstElementChild;
    if (cls) el.classList.add(cls);
    el.setAttribute("role", el.getAttribute("role") || "dialog");
    el.setAttribute("aria-modal", "true");
    if (!el.getAttribute("aria-labelledby")) el.setAttribute("aria-label", label);
    document.body.appendChild(el);
    document.body.style.overflow = "hidden";
    const focusables = () => $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', el).filter(x => x.offsetParent !== null || x === document.activeElement);
    function close() {
      el.remove(); document.body.style.overflow = "";
      document.removeEventListener("keydown", key);
      if (returnFocus && returnFocus.focus) returnFocus.focus();
      onClose && onClose();
    }
    function key(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key === "Tab") {
        const f = focusables(); if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("keydown", key);
    el.addEventListener("click", (e) => {
      if (e.target === el && el.classList.contains("scrim")) close();
      if (e.target.closest("[data-close]")) close();
    });
    setTimeout(() => { const f = $("[autofocus]", el) || focusables()[0]; f && f.focus(); }, 30);
    return { el, close };
  }

  function openMenu(btn) {
    overlay(`<div class="menu-sheet">
      <div class="menu-sheet__top"><a class="logo" href="index.html">RAUM<span>&amp;</span>FORM</a><button class="icon-btn" data-close aria-label="Close menu">${icon("close")}</button></div>
      <div class="menu-sheet__body">
        <form action="collection.html" role="search" class="mb-24"><label class="sr-only" for="m-search">Search</label>
          <div style="position:relative">${icon("search", "icon icon--sm")}<input id="m-search" name="q" class="input" placeholder="Search designer, piece or lot" style="padding-left:40px"></div></form>
        <nav class="menu-sheet__links" aria-label="Main">
          <a href="collection.html">Collection <span class="meta t2">${products.length}</span></a>
          <a href="designers.html">Designers <span class="meta t2">${designers.length}</span></a>
          <a href="sell.html">Sell with us</a><a href="about.html">About</a><a href="about.html#faq" data-close>Questions</a>
        </nav></div>
      <div class="menu-sheet__bottom"><a href="cart.html" class="link">Cart (${cartCount()})</a><span class="meta t2">Collectible design, 1950 to 1990</span></div></div>`,
      { label: "Menu", returnFocus: btn });
    const ic = $(".menu-sheet .icon--sm"); if (ic) Object.assign(ic.style, { position: "absolute", left: "14px", top: "16px" });
  }

  function openSearch(btn) {
    const { el, close } = overlay(`<div class="search-pop scrim"><div class="search-pop__panel"><div class="container">
      <form class="search-pop__form" action="collection.html" role="search">
        <label class="sr-only" for="q-search">Search the collection</label>
        <input id="q-search" name="q" placeholder="Search designer, piece or lot number" autocomplete="off" autofocus>
        <button class="btn btn--primary" type="submit">Search</button>
        <button class="icon-btn" type="button" data-close aria-label="Close search">${icon("close")}</button>
      </form>
      <p class="search-pop__hint caption t2">Try “teak”, “Halvorsen” or “R&amp;F-0142”.</p></div></div></div>`, { label: "Search", returnFocus: btn });
  }

  function toast(html, ms = 4200) {
    $$(".toast").forEach(t => t.remove());
    const t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status"); t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms);
  }

  /* ---------- shared fragments ---------- */
  function statusBadge(st) {
    if (st === "reserved") return `<span class="badge badge--reserved card__badge">Reserved</span>`;
    if (st === "reserved-you") return `<span class="badge badge--reserved card__badge">Reserved for you</span>`;
    if (st === "sold") return `<span class="badge badge--sold card__badge">Sold</span>`;
    return "";
  }
  function priceLine(p, st) {
    if (st === "sold") return `<p class="price card__price">Sold</p>`;
    if (p.status === "request") return `<p class="price card__price">Price on request</p>`;
    return `<p class="price card__price">${eur(p.price)}</p>`;
  }
  function card(p, { lazy = true } = {}) {
    const st = statusOf(p.id);
    const showOffer = p.offer && (st === "available" || st === "reserved-you");
    return `<article class="card">
      <div class="card__media"><img src="${p.card}" alt="${esc(p.title)}, ${esc(p.designer)}" width="640" height="480" ${lazy ? 'loading="lazy"' : ""} decoding="async">${statusBadge(st)}</div>
      <div class="card__body">
        <p class="meta t2">${esc(p.ref)} · ${esc(p.country)} · ${p.year}</p>
        <h3 class="card__title"><a href="product.html?id=${p.id}">${esc(p.title)}</a></h3>
        <p class="card__designer">${esc(p.designer)}</p>
        <p class="card__dims">${esc(p.dims)}</p>
        ${priceLine(p, st)}
        ${showOffer ? `<p class="card__offer">Welcome offer · −20%</p>` : ""}
      </div></article>`;
  }

  function conditionBlock(grade, { compact = false } = {}) {
    const c = CONDITION[grade];
    return `<div class="condition">
      <h3 class="${compact ? "h3" : "h2"}" style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap">Condition ${grade} / 5 <span class="body-lg" style="font-family:var(--f-text);font-weight:400;letter-spacing:0">${c.label}</span></h3>
      <div class="condition-bar" role="img" aria-label="Condition grade ${grade} of 5: ${c.label}">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= grade ? "is-on" : ""}"></span>`).join("")}</div>
      <div class="condition-scale"><span>1 Needs restoration</span><span>5 Excellent vintage condition</span></div>
      <p class="t2 mt-16 body-sm">${c.note}</p>
      <a class="link link--sm" href="about.html#faq-authenticity">How we grade condition</a>
    </div>`;
  }

  function alertBox({ type = "info", title, body = "", actions = "", role }) {
    const ic = { info: "info", success: "checkCircle", warning: "warning", error: "error" }[type];
    const cls = type === "error" ? "alert--error" : type === "warning" ? "alert--warning" : "";
    return `<div class="alert ${cls}" ${role ? `role="${role}"` : ""}>${icon(ic)}<div><p class="alert__title">${title}</p>${body ? `<p class="alert__body">${body}</p>` : ""}${actions ? `<div class="alert__actions">${actions}</div>` : ""}</div></div>`;
  }

  /* ---------- prototype controls ---------- */
  function protoPanel() {
    const btn = document.createElement("button");
    btn.className = "proto-btn"; btn.type = "button"; btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<span class="hide-mobile">Prototype controls</span><span class="show-mobile">Demo</span>'; btn.setAttribute("aria-label", "Prototype controls");
    document.body.appendChild(btn);
    let panel = null;
    function render() {
      const r = state.reservation;
      const rp = r ? byId(r.id) : null;
      const pay = state.sim.payment;
      const inCart = state.cart.filter(id => statusOf(id) !== "sold");
      return `<h2>Prototype controls</h2>
        <p class="caption t2 mt-8">Concept prototype. Use these to see states that normally depend on time, other buyers or the payment provider. Nothing is charged.</p>
        <h3>Reservation</h3>
        ${rp ? `<p class="caption">Held: ${esc(rp.title)} · ${fmtLeft(store.timeLeft())}</p>
          <button class="opt" data-sim="warn">Jump to 45 minutes left (warning)</button>
          <button class="opt" data-sim="expire">Let the reservation expire now</button>` : `<p class="caption t2">No active reservation. Reserve a piece from its page or the cart.</p>`}
        <h3>Other buyers</h3>
        ${inCart.length ? inCart.map(id => `<button class="opt" data-sim="sell" data-id="${id}">Another buyer buys “${esc(byId(id).title)}”</button>`).join("") +
          inCart.filter(id => statusOf(id) === "available").map(id => `<button class="opt" data-sim="take" data-id="${id}">Another buyer reserves “${esc(byId(id).title)}”</button>`).join("")
          : `<p class="caption t2">Add a piece to the cart to simulate other buyers.</p>`}
        <h3>Next payment result</h3>
        ${[["success", "Payment succeeds"], ["failed", "Payment failed (no charge)"], ["network", "Network error"]].map(([k, l]) => `<button class="opt" data-sim="pay" data-v="${k}" aria-pressed="${pay === k}">${l}</button>`).join("")}
        <h3>Demo data</h3>
        <button class="opt" data-sim="reset">Reset the prototype</button>`;
    }
    function open() {
      panel = document.createElement("div");
      panel.className = "proto"; panel.setAttribute("role", "region"); panel.setAttribute("aria-label", "Prototype controls");
      panel.innerHTML = render();
      document.body.appendChild(panel);
      btn.setAttribute("aria-expanded", "true");
      panel.addEventListener("click", (e) => {
        const b = e.target.closest("[data-sim]"); if (!b) return;
        const k = b.dataset.sim, id = b.dataset.id;
        if (k === "warn" && state.reservation) state.reservation.expires = Date.now() + 45 * 60000;
        if (k === "expire" && state.reservation) state.reservation.expires = Date.now() - 1000;
        if (k === "sell") { if (!state.sim.sold.includes(id)) state.sim.sold.push(id); if (state.cart.includes(id)) state.soldNotice = id; if (state.reservation && state.reservation.id === id) state.reservation = null; }
        if (k === "take") { if (!state.sim.takenByOther.includes(id)) state.sim.takenByOther.push(id); }
        if (k === "pay") state.sim.payment = b.dataset.v;
        if (k === "reset") { store.reset(); location.reload(); return; }
        checkExpiry(); save();
        panel.innerHTML = render();
        toast("Prototype state updated.");
        document.dispatchEvent(new CustomEvent("rf:sim"));
      });
    }
    function close() { panel && panel.remove(); panel = null; btn.setAttribute("aria-expanded", "false"); }
    btn.addEventListener("click", () => panel ? close() : open());
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && panel) { close(); btn.focus(); } });
  }

  /* ---------- reveal ---------- */
  function reveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("is-in")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(e => io.observe(e));
  }

  /* ---------- form validation helper ---------- */
  function setError(input, msg) {
    const field = input.closest(".field") || input.parentElement;
    let err = field.querySelector(".error-msg");
    const id = (input.id || input.name) + "-err";
    if (msg) {
      input.setAttribute("aria-invalid", "true");
      if (!err) { err = document.createElement("p"); err.className = "error-msg"; err.id = id; field.appendChild(err); }
      err.innerHTML = icon("error") + `<span>${msg}</span>`;
      const db = (input.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
      if (!db.includes(id)) input.setAttribute("aria-describedby", [...db, id].join(" "));
    } else {
      input.removeAttribute("aria-invalid");
      if (err) err.remove();
      const db = (input.getAttribute("aria-describedby") || "").split(" ").filter(x => x && x !== id);
      db.length ? input.setAttribute("aria-describedby", db.join(" ")) : input.removeAttribute("aria-describedby");
    }
  }
  /** rules: [[inputEl, fn(value) => errorMsg|null, label]] ; renders error summary into summaryHost */
  function validate(rules, summaryHost) {
    const errs = [];
    rules.forEach(([inp, fn, label]) => {
      const m = fn(inp.type === "checkbox" ? inp.checked : inp.value.trim(), inp);
      setError(inp, m);
      if (m) errs.push({ inp, m, label });
    });
    if (summaryHost) {
      if (errs.length) {
        summaryHost.innerHTML = `<div class="error-summary" role="alert" tabindex="-1"><h2>${icon("error", "icon icon--sm")}Check ${errs.length === 1 ? "1 field" : errs.length + " fields"} to continue</h2><ul>${errs.map(e => `<li><a href="#${e.inp.id}">${esc(e.label)}: ${esc(e.m)}</a></li>`).join("")}</ul></div>`;
        summaryHost.hidden = false;
        const box = summaryHost.firstElementChild;
        box.focus();
        box.addEventListener("click", (ev) => { const a = ev.target.closest("a"); if (!a) return; ev.preventDefault(); const t = document.getElementById(a.getAttribute("href").slice(1)); t && t.focus(); });
      } else { summaryHost.innerHTML = ""; summaryHost.hidden = true; }
    } else if (errs[0]) errs[0].inp.focus();
    return errs.length === 0;
  }
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  /* ---------- init ---------- */
  checkExpiry();
  renderHeader(); renderFooter(); bindHeader();
  if (document.body.dataset.proto !== "off") protoPanel();
  document.addEventListener("DOMContentLoaded", reveal);
  if (document.readyState !== "loading") setTimeout(reveal, 0);
  setInterval(() => { if (checkExpiry()) document.dispatchEvent(new CustomEvent("rf:sim")); }, 15000);
  window.addEventListener("storage", (e) => { if (e.key === KEY) location.reload(); });

  window.RF = { $, $$, esc, eur, qs, byId, icon, store, statusOf, fmtLeft, offerFor, previewOffer, shipQuote, swissVat, SHIP_COUNTRIES, EU_RULE, OTHER_RULE, OFFER_RATE, SUB_RATE, card, conditionBlock, alertBox, overlay, toast, validate, setError, isEmail, products, designers, CONDITION, page, reveal };
})();
