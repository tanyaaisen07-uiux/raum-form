(function () {
  const { $, $$, esc, eur, icon, qs, byId, products, store, statusOf, fmtLeft, offerFor, card, conditionBlock, alertBox, overlay, toast, validate, isEmail, CONDITION } = window.RF;
  const root = $("#product-root");
  const p = byId(qs("id") || "lounge-chair-no-7");
  if (!p) {
    root.innerHTML = `<div class="empty" style="padding-top:64px"><h1 class="h1">This piece is no longer listed</h1><p class="t2 mt-16">It may have been sold or the link is incomplete.</p><div class="btn-row mt-24"><a class="btn btn--primary" href="collection.html">Browse the collection</a></div></div>`;
    return;
  }
  document.title = `${p.title} · ${p.designer} · Raum & Form`;
  let country = "Spain";

  const vsrc = (base) => base + (matchMedia("(max-width: 1023px)").matches ? "-960.mp4" : ".mp4");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function galleryHTML() {
    const imgs = p.images;
    const n = imgs.length;
    const photos = imgs.filter(im => !im.video).length, videos = n - photos;
    const items = imgs.map((im, i) => {
      const cls = im.kind === "main" ? "gallery__item--main" : im.kind === "wide" ? "gallery__item--wide" : "";
      const media = im.video
        ? `<video src="${vsrc(im.video)}" poster="${im.poster}" muted loop playsinline preload="none" ${reduce ? "" : "autoplay"} aria-hidden="true"></video><span class="gallery__tag">Video</span>`
        : `<img src="${im.src}" alt="${esc(im.alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">`;
      return `<button type="button" class="gallery__item ${cls}" data-open="${i}" aria-label="View ${im.video ? "video" : "photo"} ${i + 1} of ${n} full screen: ${esc(im.alt)}">${media}
        ${i === 0 ? `<span class="gallery__open">1 / ${n} · View full screen</span>` : ""}</button>`;
    }).join("");
    return `<div class="gallery" aria-label="Photos">${items}<p class="gallery__note">${photos} photos${videos ? ` · ${videos} video` : ""} · Click any image to view it full screen</p></div>`;
  }

  function statusLine(st) {
    if (st === "available") return `<p class="status-line"><span class="dot" aria-hidden="true"></span>Available · one piece</p>`;
    if (st === "reserved-you") return `<p class="status-line status-line--reserved"><span class="dot" aria-hidden="true"></span>Reserved for you</p>`;
    if (st === "reserved") return `<p class="status-line status-line--reserved"><span class="dot" aria-hidden="true"></span>Reserved · held for another buyer</p>`;
    if (st === "sold") return `<p class="status-line status-line--sold"><span class="dot" aria-hidden="true"></span>Sold</p>`;
    return `<p class="status-line"><span class="dot" aria-hidden="true"></span>Available · price on request</p>`;
  }

  function priceHTML(st) {
    if (st === "sold") return `<p class="price-lg">Sold</p><p class="caption t2 mt-8">Sold at the listed price. Similar pieces are shown below.</p>`;
    if (p.status === "request") return `<p class="price-lg">Price on request</p><p class="caption t2 mt-8">Send an enquiry and we reply within one working day. This piece cannot be reserved or added to the cart.</p>`;
    const off = offerFor(p);
    return `<p class="price-lg">${eur(p.price)}</p>
      ${off && st !== "reserved" ? `<p class="body-sm accent mt-4"><strong style="font-weight:500">${eur(p.price - off)}</strong> &nbsp;with the first-order offer · −20%</p>
      <p class="caption t2 mt-4">For new customers, on eligible pieces. Applied at checkout once eligibility is confirmed. Not combined with other offers.</p>` : ""}
      <p class="caption t2 mt-4">incl. VAT</p>`;
  }

  function actionsHTML(st) {
    const inCart = store.inCart(p.id);
    if (st === "available") return `
      ${inCart ? `<a class="btn btn--primary btn--block" href="cart.html">In your cart · View cart</a>` : `<button type="button" class="btn btn--primary btn--block" data-act="add">Add to cart</button>`}
      <button type="button" class="btn btn--secondary btn--block mt-8" data-act="reserve">Reserve free for 48 hours</button>
      <p class="caption t2 mt-12">Free, no payment. One active reservation per customer, cancel anytime. A reservation is not a purchase. Adding to the cart does not hold the piece.</p>
      <button type="button" class="link mt-4" data-act="enquire">Enquire about this piece</button>`;
    if (st === "reserved-you") {
      const left = store.timeLeft();
      const warn = left < 3600000;
      return `<div class="timer ${warn ? "timer--warning" : ""}" aria-live="polite">${icon(warn ? "warning" : "clock")}<div>
          <p class="timer__title">Reserved for you · <span data-left>${fmtLeft(left)}</span></p>
          <p class="timer__body">Free reservation. Complete checkout before it ends, or it returns to the collection.</p></div></div>
        <a class="btn btn--primary btn--block mt-16" href="cart.html">Go to cart and checkout</a>
        <button type="button" class="link mt-8" data-act="cancel">Cancel reservation</button>`;
    }
    if (st === "reserved") return `${alertBox({ type: "info", title: "Reserved by another buyer", body: "Held free for up to 48 hours. If they don't buy it, it returns to the collection and you can reserve it." })}
      <button type="button" class="btn btn--secondary btn--block mt-16" data-act="notify">Notify me if it becomes available</button>
      <a class="link mt-8" href="#similar">See similar pieces</a>`;
    if (st === "sold") return `<a class="btn btn--primary btn--block" href="#similar">See similar pieces</a>
      <button type="button" class="link mt-8" data-act="enquire">Ask us to find a similar piece</button>`;
    return `<button type="button" class="btn btn--primary btn--block" data-act="enquire">Enquire about this piece</button>
      <p class="caption t2 mt-12">Price on request pieces are sold by enquiry only: no cart or reservation.</p>`;
  }

  function deliveryHTML(st) {
    if (st === "sold") return "";
    const C = ["Spain", "France", "Germany", "Switzerland"];
    const line = country === "Spain" ? "€180 · 7 to 10 days · crated and insured" : "Calculated at checkout · crated and insured";
    return `<div class="details__block" style="border-top:1px solid var(--border-strong)">
      <p class="caption t2" id="deliv-label">Delivery to</p>
      <div class="chips mt-12" role="radiogroup" aria-labelledby="deliv-label">${C.map(c => `<button type="button" class="chip" role="radio" aria-checked="${country === c}" data-country="${c}">${c}</button>`).join("")}</div>
      <p class="body-sm mt-12" aria-live="polite">${line}</p>
      <p class="caption t2 mt-8">Spain price is illustrative. France, Germany and Switzerland: delivery calculated at checkout. Other destinations: <a href="contact.html">contact us</a> for a delivery quote.</p>
    </div>`;
  }

  function render() {
    const st = statusOf(p.id);
    const c = CONDITION[p.condition];
    const similar = products.filter(x => x.id !== p.id).sort((a, b) => (b.type === p.type) - (a.type === p.type) || (statusOf(a.id) === "sold") - (statusOf(b.id) === "sold")).slice(0, 4);
    root.innerHTML = `
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="collection.html">Collection</a><span aria-hidden="true">/</span><a href="collection.html?type=${p.type}">${p.type}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.title)}</span></nav>
      <div class="product">
        ${galleryHTML()}
        <div class="details">
          <div class="details__head">
            <p class="meta t2">${esc(p.ref)}</p>
            <p class="body mt-8">${esc(p.designer)}</p>
            <h1 class="h1 details__title">${esc(p.title)}</h1>
            <p class="caption t2">${esc(p.country)} · ${p.year} · ${esc(p.materialText)}</p>
            <div class="mt-8">${statusLine(st)}</div>
          </div>
          <div class="details__block" style="padding-top:0">${priceHTML(st)}</div>
          <div class="details__block" style="padding-top:0" id="actions">${actionsHTML(st)}</div>
          ${deliveryHTML(st)}
          <dl class="specs">
            <div><dt>Designer</dt><dd>${esc(p.designer)}</dd></div>
            <div><dt>Manufacturer</dt><dd>${esc(p.manufacturer)}</dd></div>
            <div><dt>Country</dt><dd>${esc(p.country)}</dd></div>
            <div><dt>Production year</dt><dd>${p.year}</dd></div>
            <div><dt>Materials</dt><dd>${esc(p.materialText)}</dd></div>
            <div><dt>Dimensions</dt><dd>${esc(p.dimsFull)}</dd></div>
            <div><dt>Condition</dt><dd>${p.condition} / 5 · ${c.label}</dd></div>
          </dl>
          <div class="mt-32"><h2 class="body" style="font-weight:500">About this piece</h2>${p.about.map(t => `<p class="body-sm mt-12">${esc(t)}</p>`).join("")}</div>
        </div>
      </div>

      <section class="section" aria-label="Condition report">
        <div class="condition-sect">
          <div>${conditionBlock(p.condition)}
            <p class="body-lg mt-24">${esc(p.conditionText)}</p>
            <p class="body-sm t2 mt-16">Every mark we found is photographed here. If the piece arrives different from this report, you can return it.</p></div>
          ${p.flaws ? `<div class="flaws">${p.flaws.map((fl, i) => `<figure><button type="button" data-flaw="${i}" aria-label="View flaw photo ${i + 1} full screen: ${esc(fl.caption)}"><img src="${fl.src}" alt="${esc(fl.caption)}" loading="lazy"></button><figcaption>${String(i + 1).padStart(2, "0")} &nbsp;${esc(fl.caption)}</figcaption></figure>`).join("")}</div>`
            : `<div class="side-note"><p class="body-sm">Flaw photos</p><p class="caption t2 mt-8">Close-ups of every mark are added after the team's inspection. Demo listing: photos to be added.</p></div>`}
        </div>
      </section>

      <section class="section" aria-labelledby="prov-title">
        <div class="prov">
          <h2 class="h3" id="prov-title">Provenance and authenticity</h2>
          <div class="stack-16">${p.provenance ? `<p class="body-lg">${esc(p.provenance)}</p><p class="body-sm t2">Authenticity: ${esc(p.authenticity)}</p><p class="caption t2">${esc(p.source)}</p>`
            : `<p class="body-lg">To be confirmed.</p><p class="body-sm t2">We list provenance only when it is documented. For this demo listing, no provenance information has been supplied yet, so none is shown.</p>`}</div>
        </div>
      </section>

      <section class="section" id="similar" aria-labelledby="sim-title" style="scroll-margin-top:100px">
        <div class="section-head"><h2 class="h2" id="sim-title">Similar pieces</h2><a class="link" href="collection.html?type=${p.type}">All ${p.type.toLowerCase()}</a></div>
        <div class="cards">${similar.map(x => card(x)).join("")}</div>
      </section>`;
  }

  function lightbox(list, start, opener) {
    let i = start;
    const { el, close } = overlay(`<div class="lightbox" aria-labelledby="lb-title">
      <div class="lightbox__top"><p id="lb-title" class="body-sm"><span data-i></span> · ${esc(p.title)}</p><button class="icon-btn" data-close aria-label="Close full screen view">${icon("close")}</button></div>
      <div class="lightbox__stage"><img data-img alt=""><video data-vid muted loop playsinline controls hidden></video>
        ${list.length > 1 ? `<button class="lightbox__nav lightbox__nav--prev" data-nav="-1" aria-label="Previous photo">${icon("left")}</button><button class="lightbox__nav lightbox__nav--next" data-nav="1" aria-label="Next photo">${icon("right")}</button>` : ""}</div>
      ${list.length > 1 ? `<div class="lightbox__thumbs">${list.map((im, k) => `<button data-k="${k}" aria-label="${im.video ? "Video" : "Photo"} ${k + 1}"><img src="${im.src || im.poster}" alt=""></button>`).join("")}</div>` : ""}
    </div>`, { label: "Photo viewer", returnFocus: opener });
    const show = () => {
      const it = list[i], img = $("[data-img]", el), vid = $("[data-vid]", el);
      if (it.video) { img.hidden = true; vid.hidden = false; vid.poster = it.poster; vid.src = vsrc(it.video); vid.setAttribute("aria-label", it.alt); if (!reduce) vid.play().catch(() => {}); }
      else { vid.pause(); vid.hidden = true; vid.removeAttribute("src"); img.hidden = false; img.src = it.src; img.alt = it.alt || it.caption || ""; }
      $("[data-i]", el).textContent = `${i + 1} / ${list.length}`;
      $$("[data-k]", el).forEach(b => b.setAttribute("aria-current", String(+b.dataset.k === i)));
    };
    show();
    el.addEventListener("click", (e) => {
      const n = e.target.closest("[data-nav]"); if (n) { i = (i + +n.dataset.nav + list.length) % list.length; show(); }
      const k = e.target.closest("[data-k]"); if (k) { i = +k.dataset.k; show(); }
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { i = (i + 1) % list.length; show(); }
      if (e.key === "ArrowLeft") { i = (i - 1 + list.length) % list.length; show(); }
    });
    let x0 = null;
    el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { i = (i + (dx < 0 ? 1 : -1) + list.length) % list.length; show(); } x0 = null; });
  }

  function doReserve(replace) {
    const r = store.reserve(p.id, { replace });
    if (r.ok) { render(); toast(`Reserved for you for 48 hours. <a href="cart.html">Go to cart</a>`); $("#actions .link, #actions a")?.focus(); return; }
    if (r.reason === "has-other") {
      const cur = byId(r.current);
      const { el, close } = overlay(`<div class="scrim scrim--center"><div class="dialog" aria-labelledby="rv-title">
        <div class="dialog__head"><h2 class="h3" id="rv-title">You already hold a piece</h2><button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
        <div class="dialog__body"><p class="t2">${esc(cur.title)} is reserved for you (${fmtLeft(store.timeLeft())}). Each customer can hold one piece at a time.</p>
        <p class="t2 mt-12">Release it and reserve ${esc(p.title)} instead? ${esc(cur.title)} stays in your cart, not reserved.</p>
        <div class="btn-row mt-24"><button class="btn btn--primary" data-yes>Release and reserve this piece</button><button class="link" data-close>Keep my current reservation</button></div></div></div></div>`, { label: "Reservation", returnFocus: document.activeElement });
      $("[data-yes]", el).addEventListener("click", () => { close(); doReserve(true); });
    } else { render(); toast("This piece is no longer available to reserve."); }
  }

  function enquiry(kind, opener) {
    const notify = kind === "notify";
    const { el, close } = overlay(`<div class="scrim scrim--center"><div class="dialog" aria-labelledby="eq-title">
      <div class="dialog__head"><h2 class="h3" id="eq-title">${notify ? "Notify me" : "Enquire about this piece"}</h2><button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
      <form class="dialog__body" novalidate>
        <p class="t2 body-sm">${esc(p.title)} · ${esc(p.ref)}</p>
        <div class="form-stack mt-24">
          ${notify ? "" : `<div class="field"><label for="eq-name">Name *</label><input id="eq-name" class="input" autocomplete="name"></div>`}
          <div class="field"><label for="eq-email">Email *</label><input id="eq-email" class="input" type="email" autocomplete="email"></div>
          ${notify ? `<p class="caption t2">One email if the reservation ends and the piece returns to the collection. Nothing else.</p>` : `<div class="field"><label for="eq-msg">Message *</label><textarea id="eq-msg" class="textarea">I'd like to know more about ${esc(p.title)} (${esc(p.ref)}).</textarea></div>`}
        </div>
        <div class="btn-row mt-24"><button class="btn btn--primary" type="submit">${notify ? "Notify me" : "Send enquiry"}</button><button type="button" class="link" data-close>Cancel</button></div>
      </form></div></div>`, { label: "Enquiry", returnFocus: opener });
    $("form", el).addEventListener("submit", (e) => {
      e.preventDefault();
      const rules = [[$("#eq-email", el), v => !v ? "Enter your email address." : !isEmail(v) ? "Enter an email like name@example.com." : null, "Email"]];
      if (!notify) { rules.unshift([$("#eq-name", el), v => v ? null : "Enter your name.", "Name"]); rules.push([$("#eq-msg", el), v => v.length < 5 ? "Write a short message." : null, "Message"]); }
      if (!validate(rules)) return;
      const btn = $("button[type=submit]", el); btn.classList.add("is-loading");
      setTimeout(() => {
        $(".dialog__body", el).innerHTML = alertBox({ type: "success", title: notify ? "You're on the list" : "Enquiry sent", body: notify ? "We'll email you once if this piece becomes available (concept prototype, no email is sent)." : "We answer within one working day (concept prototype, no message is sent)." }) + `<div class="btn-row mt-24"><button class="btn btn--primary" data-close>Done</button></div>`;
        $("[data-close].btn", el).focus();
      }, 700);
    });
  }

  root.addEventListener("click", (e) => {
    const a = e.target.closest("[data-act]");
    if (a) {
      const k = a.dataset.act;
      if (k === "add") { store.addToCart(p.id); render(); toast(`Added to cart, not reserved. <a href="cart.html">View cart</a>`); const b = $("#actions a.btn"); b && b.focus(); }
      if (k === "reserve") doReserve(false);
      if (k === "cancel") { store.cancelReservation(); render(); toast("Reservation cancelled. The piece is back in the collection."); }
      if (k === "enquire" || k === "notify") enquiry(k, a);
    }
    const g = e.target.closest("[data-open]"); if (g) lightbox(p.images, +g.dataset.open, g);
    const fl = e.target.closest("[data-flaw]"); if (fl) lightbox(p.flaws.map(x => ({ src: x.src, alt: x.caption })), +fl.dataset.flaw, fl);
    const c = e.target.closest("[data-country]"); if (c) { country = c.dataset.country; const y = scrollY; render(); scrollTo(0, y); $(`[data-country="${country}"]`).focus(); }
  });
  root.addEventListener("keydown", (e) => {
    const c = e.target.closest("[data-country]"); if (!c || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const all = $$("[data-country]"); const i = all.indexOf(c) + (e.key === "ArrowRight" ? 1 : -1);
    const n = all[(i + all.length) % all.length]; n.click();
  });

  render();
  document.addEventListener("rf:sim", render);
  setInterval(() => { const el = $("[data-left]"); if (el) el.textContent = fmtLeft(store.timeLeft()); }, 30000);
})();
