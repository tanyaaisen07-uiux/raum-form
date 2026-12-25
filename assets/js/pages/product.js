(function () {
  const { $, $$, esc, eur, icon, qs, byId, products, store, statusOf, fmtLeft, offerFor, previewOffer, shipQuote, swissVat, EU_RULE, OTHER_RULE, SHIP_COUNTRIES, card, conditionBlock, alertBox, overlay, toast, validate, isEmail, CONDITION } = window.RF;
  const root = $("#product-root");
  const p = byId(qs("id") || "lounge-chair-no-7");
  if (!p) {
    root.innerHTML = `<div class="empty" style="padding-top:64px"><h1 class="h1">This piece is no longer listed</h1><p class="t2 mt-16">It may have been sold or the link is incomplete.</p><div class="btn-row mt-24"><a class="btn btn--primary" href="collection.html">Browse the collection</a></div></div>`;
    return;
  }
  document.title = `${p.title} · ${p.designer} · Raum & Form`;
  let country = store.state.delivery.country || "Spain";
  let gradePeek = p.condition;

  const GROUPS = [["all", "All"], ["situ", "In situ"], ["details", "Details & joinery"], ["mark", "Maker's mark"], ["flaws", "Documented flaws"]];
  const media = () => p.images.map((im, i) => Object.assign({}, im, { idx: i })).concat((p.flaws || []).map((f, i) => ({ src: f.src, alt: f.caption, group: "flaws", flaw: i })));
  let tab = "all";
  function galleryHTML() {
    const all = media();
    const list = tab === "all" ? all.filter(m => m.group !== "flaws") : all.filter(m => m.group === tab);
    const tabs = GROUPS.map(([k, l]) => {
      const n = k === "all" ? all.filter(m => m.group !== "flaws").length : all.filter(m => m.group === k).length;
      return n ? `<button type="button" class="chip" role="tab" aria-selected="${tab === k}" aria-pressed="${tab === k}" data-tab="${k}">${l} <span class="t2" aria-hidden="true">${n}</span></button>` : "";
    }).join("");
    const items = list.map((im, i) => {
      const cls = tab !== "all" && im.group === "flaws" ? "" : im.kind === "main" ? "gallery__item--main" : im.kind === "wide" ? "gallery__item--wide" : "";
      return `<button type="button" class="gallery__item ${cls}" data-open="${i}" aria-label="View ${esc(im.alt)} full screen, ${i + 1} of ${list.length}">
        <img src="${im.src}" alt="${esc(im.alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">
        ${i === 0 ? `<span class="gallery__open">1 / ${list.length} · View full screen</span>` : ""}</button>`;
    }).join("");
    return `<div class="gallery-wrap" id="gallery">
      <div class="chips gallery__tabs" role="tablist" aria-label="Photo views">${tabs}</div>
      <div class="gallery" role="tabpanel">${items}<p class="gallery__note">${list.length} photos · Click any photo to view it full screen and zoom in</p></div></div>`;
  }
  function paintGallery() { const y = scrollY; $("#gallery").outerHTML = galleryHTML(); scrollTo(0, y); }
  function currentList() { const all = media(); return tab === "all" ? all.filter(m => m.group !== "flaws") : all.filter(m => m.group === tab); }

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
    const po = previewOffer(p), off = offerFor(p, po.rate);
    return `<p class="price-lg">${eur(p.price)}</p>
      ${off && st !== "reserved" ? `<p class="body-sm accent mt-4"><strong style="font-weight:500">${eur(p.price - off)}</strong> &nbsp;${po.kind === "first" ? "with the welcome offer · −20%" : "with your subscriber offer · −15%"}</p>
      <p class="caption t2 mt-4">${po.kind === "first" ? "Welcome offer for new customers (your email has no completed order with us), on eligible pieces like this one. We check it at checkout, before payment." : "Your newsletter offer: 15% on one eligible purchase while your subscription is active."} Offers are never combined; you always see which one applies and why.</p>` : ""}
      <p class="caption t2 mt-4">Price includes VAT, not shown separately because the piece is second-hand (margin scheme). For delivery to Switzerland, Swiss import VAT (8.1%) is extra and paid on delivery.</p>
      <p class="caption mt-8">Choose your delivery country below to see the estimated total.</p>`;
  }

  function actionsHTML(st) {
    const inCart = store.inCart(p.id);
    if (st === "available") return `
      ${inCart ? `<a class="btn btn--primary btn--block" href="cart.html">In your cart · View cart</a>` : `<button type="button" class="btn btn--primary btn--block" data-act="add">Add to cart</button>`}
      <button type="button" class="btn btn--secondary btn--block mt-8" data-act="reserve">Reserve free for 48 hours</button>
      <p class="caption t2 mt-12">Free, no payment. One active reservation per customer, cancel anytime. A reservation is not a purchase. Adding to the cart does not hold the piece.</p>
      ${secondary(false, true)}`;
    if (st === "reserved-you") {
      const left = store.timeLeft();
      const warn = left < 3600000;
      return `<div class="timer ${warn ? "timer--warning" : ""}" aria-live="polite">${icon(warn ? "warning" : "clock")}<div>
          <p class="timer__title">Reserved for you · <span data-left>${fmtLeft(left)}</span></p>
          <p class="timer__body">Free reservation. Complete checkout before it ends, or it returns to the collection.</p></div></div>
        <a class="btn btn--primary btn--block mt-16" href="cart.html">Go to cart and checkout</a>
        <button type="button" class="link mt-8" data-act="cancel">Cancel reservation</button>${secondary()}`;
    }
    if (st === "reserved") return `${alertBox({ type: "info", title: "Reserved by another buyer", body: "Held free for up to 48 hours. If they don't buy it, it returns to the collection and you can reserve it." })}
      <button type="button" class="btn btn--secondary btn--block mt-16" data-act="notify">Notify me if it becomes available</button>
      <a class="link mt-8" href="#similar">See similar pieces</a>`;
    if (st === "sold") return `<a class="btn btn--primary btn--block" href="#similar">See similar pieces</a>
      <button type="button" class="link mt-8" data-act="enquire">Ask us to find a similar piece</button>`;
    return `<button type="button" class="btn btn--primary btn--block" data-act="enquire">Ask a specialist about this piece</button>
      <p class="caption t2 mt-12">Price on request pieces are sold by enquiry only: no cart or reservation.</p>${secondary(true)}`;
  }

  function secondary(noEnquire, canReserve) {
    return `<details class="more-info mt-16">
      <summary>Need more information?${icon("plus")}</summary>
      <div class="more-info__body">
        ${noEnquire ? "" : `<button type="button" class="more-info__item" data-act="enquire"><strong>Ask a specialist</strong><span class="t2">Questions about condition, history or fit. Reply within one working day.${canReserve ? " To keep the piece while you wait, reserve it free for 48 hours." : ""}</span></button>`}
        <button type="button" class="more-info__item" data-act="video"><strong>Request a video viewing</strong><span class="t2">A live call from the warehouse, about 15 minutes, free.</span></button>
        <button type="button" class="more-info__item" data-act="share"><strong>Share with your designer</strong><span class="t2">Send this piece to your interior designer or partner.</span></button>
        <a class="more-info__item" href="about.html#faq"><strong>Read the FAQ</strong><span class="t2">Authenticity, damage in transit and returns.</span></a>
      </div></details>`;
  }

  function inspectionHTML() {
    const mm = p.makersMark;
    const rows = [
      { title: "Authenticity and maker's mark", state: mm ? (mm.photo ? "Documented" : "Label confirmed") : "Checked",
        body: (mm ? `<p>${esc(mm.found)}</p>${mm.photo ? `<img class="mt-12" src="${mm.photo}" alt="Maker's label under the seat" loading="lazy" style="display:block;width:100%;max-width:440px;height:auto">` : `<p class="t2 mt-8">Shown up close in a video viewing.</p>`}<p class="t2 mt-8">${esc(mm.archive)}</p>` : `<p class="t2">Checked at inspection: construction, materials and fittings match the maker's documented production. We never guess an attribution.</p>`) + `<p class="t2 mt-8">If a piece is ever proven not authentic, we refund the full price.</p>` },
      { title: "Flaw map", state: p.flaws ? `${p.flaws.length} marks documented` : "On request",
        body: p.flaws ? `<ol class="flaw-list">${p.flaws.map((f, i) => `<li><span class="num">${String(i + 1).padStart(2, "0")}</span><span><strong>${esc(f.caption)}</strong><br><span class="t2">${esc(f.where)}</span></span><button type="button" class="link link--sm" data-flaw="${i}">View photo</button></li>`).join("")}</ol><a class="link link--sm" href="#dimensions">See them on the drawing</a>` : `<p class="t2">Close-ups of every mark and their position on the piece are sent on request and shown in a video viewing.</p>` },
      { title: "Crated size and weight", state: "Measured",
        body: `<p>${esc(p.crate)}</p><p class="t2 mt-8">Measured for this piece, so you can check doors, stairs and lifts before delivery.</p>` }
    ];
    return `<section class="report" aria-labelledby="rep-title"><h2 class="body" id="rep-title" style="font-weight:500">Inspection report · 3 checks</h2>
      ${rows.map((r, i) => `<details ${i === 0 ? "" : ""}><summary><span>${String(i + 1).padStart(2, "0")} &nbsp;${r.title}</span><span class="report__state">${r.state}</span>${icon("plus")}</summary><div class="report__body">${r.body}</div></details>`).join("")}</section>`;
  }

  const inch = (cm) => (cm / 2.54).toFixed(1);
  const lab = (k, cm) => `${k} ${cm} cm · ${inch(cm)} in`;
  function drawing() {
    const z = p.size, t = p.type;
    const round = !!z.dia;
    const W = round ? z.dia : z.w, D = round ? z.dia : z.d, H = z.h;
    const S = 230 / Math.max(W, D, H);
    const view = (wcm, kind) => {
      const w = wcm * S, h = H * S, x0 = (300 - w) / 2, y0 = 30, yb = y0 + h;
      const sh = z.seat ? z.seat * S : 0;
      let shape = "";
      const L = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
      if (t === "Seating") {
        const ys = yb - sh;
        shape = kind === "side"
          ? `<polygon points="${x0 + w * .12},${ys} ${x0 + w},${ys} ${x0 + w},${ys + 10} ${x0 + w * .12},${ys + 10}"/>` + L(x0 + w * .22, ys, x0, y0) + L(x0, y0, x0 + w * .1, y0) + L(x0 + w * .1, y0, x0 + w * .32, ys) + L(x0 + w * .15, ys + 10, x0 + w * .05, yb) + L(x0 + w * .9, ys + 10, x0 + w * .95, yb)
          : `<rect x="${x0}" y="${ys}" width="${w}" height="10"/><rect x="${x0 + w * .08}" y="${y0}" width="${w * .84}" height="${ys - y0 - 4}"/>` + L(x0 + w * .06, ys + 10, x0 + w * .06, yb) + L(x0 + w * .94, ys + 10, x0 + w * .94, yb);
      } else if (t === "Lighting") {
        const r = wcm * S / 2;
        shape = `<ellipse cx="150" cy="${y0 + r * .8}" rx="${r}" ry="${r * .8}"/>` + L(150, y0 + r * 1.6, 150, yb - 6) + `<rect x="${150 - r * .9}" y="${yb - 6}" width="${r * 1.8}" height="6"/>`;
      } else if (round) {
        shape = `<rect x="${x0}" y="${y0}" width="${w}" height="6"/><polygon points="${150 - w * .12},${y0 + 6} ${150 + w * .12},${y0 + 6} ${150 + w * .2},${yb - 6} ${150 - w * .2},${yb - 6}"/><rect x="${150 - w * .3}" y="${yb - 6}" width="${w * .6}" height="6"/>`;
      } else if (t === "Storage") {
        const leg = h * .18;
        shape = `<rect x="${x0}" y="${y0}" width="${w}" height="${h - leg}"/>` + (kind === "front" ? [1, 2, 3].map(k => L(x0 + w * k / 4, y0 + 4, x0 + w * k / 4, y0 + h - leg - 4)).join("") : "") + L(x0 + w * .06, yb - leg, x0 + w * .06, yb) + L(x0 + w * .94, yb - leg, x0 + w * .94, yb);
      } else {
        shape = `<rect x="${x0}" y="${y0}" width="${w}" height="6"/>` + L(x0 + 4, y0 + 6, x0 + 4, yb) + L(x0 + w - 4, y0 + 6, x0 + w - 4, yb);
      }
      const dimW = `<line class="dim" x1="${x0}" y1="${yb + 18}" x2="${x0 + w}" y2="${yb + 18}"/><text x="150" y="${yb + 36}" text-anchor="middle">${round ? lab("Ø", wcm) : lab(kind === "side" ? "D" : "W", wcm)}</text>`;
      const dimH = `<line class="dim" x1="${x0 - 16}" y1="${y0}" x2="${x0 - 16}" y2="${yb}"/><text x="${x0 - 22}" y="${(y0 + yb) / 2}" text-anchor="end">H ${H}</text><text x="${x0 - 22}" y="${(y0 + yb) / 2 + 14}" text-anchor="end" class="sub">${inch(H)} in</text>`;
      const dimS = z.seat && kind === "side" ? `<line class="dim" x1="${x0 + w + 16}" y1="${yb - sh}" x2="${x0 + w + 16}" y2="${yb}"/><text x="${x0 + w + 22}" y="${yb - sh / 2}">Seat ${z.seat}</text><text x="${x0 + w + 22}" y="${yb - sh / 2 + 14}" class="sub">${inch(z.seat)} in</text>` : "";
      const marks = kind === "side" && p.flaws ? p.flaws.map((f, i) => f.pos ? `<g class="mark" data-flaw="${i}" tabindex="0" role="button" aria-label="Flaw ${i + 1}: ${esc(f.caption)}"><circle cx="${x0 + w * f.pos[0]}" cy="${y0 + h * f.pos[1]}" r="11"/><text x="${x0 + w * f.pos[0]}" y="${y0 + h * f.pos[1] + 4}" text-anchor="middle">${i + 1}</text></g>` : "").join("") : "";
      return `<figure class="drawing"><svg viewBox="-40 0 400 ${yb + 50}" role="img" aria-label="${kind === "side" ? "Side" : "Front"} view: ${round ? `diameter ${wcm}` : `${kind === "side" ? "depth" : "width"} ${wcm}`} cm, height ${H} cm${z.seat && kind === "side" ? `, seat height ${z.seat} cm` : ""}"><g class="shape">${shape}</g>${dimW}${dimH}${dimS}${marks}</svg><figcaption class="caption t2">${kind === "side" ? "Side" : "Front"} view</figcaption></figure>`;
    };
    return `<section class="section" id="dimensions" aria-labelledby="dim-title" style="scroll-margin-top:100px">
      <div class="section-head"><h2 class="h3" id="dim-title">Dimensions</h2><p class="caption t2">Schematic, not to scale · cm and inches${p.flaws ? " · numbers mark documented flaws" : ""}</p></div>
      <div class="drawings">${view(W, "front")}${t === "Lighting" || round ? "" : view(D, "side")}
        <dl class="specs dims-list">${round ? `<div><dt>Diameter</dt><dd>${z.dia} cm · ${inch(z.dia)} in</dd></div>` : `<div><dt>Width</dt><dd>${z.w} cm · ${inch(z.w)} in</dd></div><div><dt>Depth</dt><dd>${z.d} cm · ${inch(z.d)} in</dd></div>`}
          <div><dt>Height</dt><dd>${z.h} cm · ${inch(z.h)} in</dd></div>${z.seat ? `<div><dt>Seat height</dt><dd>${z.seat} cm · ${inch(z.seat)} in</dd></div>` : ""}
          <div><dt>Crated</dt><dd>${esc(p.crate)}</dd></div></dl></div>
    </section>`;
  }

  function conditionDialog(opener) {
    const rows = [5, 4, 3, 2, 1].map(g => `<li class="${g === p.condition ? "is-current" : ""}"><span class="num">${g}</span><span><strong>${CONDITION[g].label}</strong>${g === p.condition ? " · this piece" : ""}<br><span>${CONDITION[g].buyer}</span> <span class="t2">${CONDITION[g].note}</span></span></li>`).join("");
    const { el, close } = overlay(`<div class="scrim scrim--center"><div class="dialog" aria-labelledby="cd-title">
      <div class="dialog__head"><h2 class="h3" id="cd-title">Condition ${p.condition} / 5 · ${CONDITION[p.condition].label}</h2><button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
      <div class="dialog__body"><p class="t2 body-sm">One scale for every piece. Our team assigns the final grade after inspection; we never use “as new”.</p>
        <ol class="grade-list mt-16">${rows}</ol>
        <p class="body-sm mt-16">${esc(p.conditionText)}</p>
        <div class="btn-row mt-24"><a class="btn btn--secondary" href="#condition" data-close>See the condition report</a></div></div></div></div>`, { label: "Condition scale", returnFocus: opener });
  }

  function videoViewing(opener) {
    const { el } = overlay(`<div class="scrim scrim--center"><div class="dialog" aria-labelledby="vv-title">
      <div class="dialog__head"><h2 class="h3" id="vv-title">Request a video viewing</h2><button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
      <form class="dialog__body" novalidate>
        <p class="t2 body-sm">A live video call from our warehouse: we show ${esc(p.title)} from every side, the joints, the label and every mark, and answer your questions. Around 15 minutes, free.</p>
        <div class="form-stack mt-24">
          <div class="field"><label for="vv-name">Name *</label><input id="vv-name" class="input" autocomplete="name"></div>
          <div class="field"><label for="vv-contact">Email or phone *</label><input id="vv-contact" class="input" autocomplete="email"></div>
          <div class="field"><span class="field-label" id="vv-app-l">Call via</span><div class="chips" role="radiogroup" aria-labelledby="vv-app-l">${["WhatsApp", "FaceTime", "Google Meet"].map((a, i) => `<button type="button" class="chip" role="radio" aria-checked="${i === 0}" data-app="${a}">${a}</button>`).join("")}</div></div>
          <div class="field"><label for="vv-time">Preferred time (CET)</label><select id="vv-time" class="select"><option>Morning, 10:00 to 13:00</option><option>Afternoon, 15:00 to 18:00</option><option>Any time, call me first</option></select></div>
        </div>
        <div class="btn-row mt-24"><button class="btn btn--primary" type="submit">Request video viewing</button><button type="button" class="link" data-close>Cancel</button></div>
      </form></div></div>`, { label: "Video viewing", returnFocus: opener });
    el.addEventListener("click", (e) => { const c = e.target.closest("[data-app]"); if (c) $$("[data-app]", el).forEach(b => b.setAttribute("aria-checked", String(b === c))); });
    $("form", el).addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate([[$("#vv-name", el), v => v ? null : "Enter your name.", "Name"], [$("#vv-contact", el), v => !v ? "Enter an email or phone number." : (isEmail(v) || v.replace(/\D/g, "").length >= 8) ? null : "Enter an email like name@example.com or a full phone number.", "Email or phone"]])) return;
      const btn = $("button[type=submit]", el); btn.classList.add("is-loading");
      setTimeout(() => { $(".dialog__body", el).innerHTML = alertBox({ type: "success", title: "Request received", body: "We'll contact you within one working day to book the call (concept prototype, nothing is sent)." }) + `<div class="btn-row mt-24"><button class="btn btn--primary" data-close>Done</button></div>`; $("[data-close].btn", el).focus(); }, 700);
    });
  }

  async function share() {
    const url = location.href.split("#")[0];
    const data = { title: `${p.title} · Raum & Form`, text: `${p.title} by ${p.designer}, ${p.year}. ${p.dimsFull}.`, url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(`${data.text} ${url}`);
      toast("Link copied. Paste it to your interior designer or partner.");
    } catch (e) { if (e && e.name !== "AbortError") toast(`Copy this link: ${esc(url)}`, 7000); }
  }

  function deliveryHTML(st) {
    if (st === "sold") return "";
    const q = shipQuote(p, country);
    return `<div class="details__block" style="border-top:1px solid var(--border-strong)">
      <p class="caption t2" id="deliv-label">Delivery to</p>
      <div class="chips mt-12" role="radiogroup" aria-labelledby="deliv-label">${SHIP_COUNTRIES.map(c => `<button type="button" class="chip" role="radio" aria-checked="${country === c}" data-country="${c}">${c}</button>`).join("")}</div>
      ${q ? `<p class="body-sm mt-12" aria-live="polite"><strong style="font-weight:500">${eur(q.price)}</strong> · crate shipping · ${q.days}</p>
      <p class="caption t2 mt-4">Optional white-glove: +${eur(q.wg)} for carrying in, unpacking and taking the crate away. Choose it in the cart.</p>` : `<p class="body-sm mt-12" aria-live="polite">We deliver across Europe. <a href="contact.html">Contact us for a quote</a>.</p>`}
      ${q && !q.customs && p.price ? `<p class="body-sm mt-12"><strong style="font-weight:500">${eur(p.price + q.price)}</strong> · total delivered to ${country}</p>` : ""}
      ${!q || !q.customs ? `<p class="caption t2 mt-4">${q && p.price ? `${eur(p.price)} for the piece and ${eur(q.price)} shipping. ${p.offer ? "Before any offer. " : ""}` : ""}${q ? EU_RULE : OTHER_RULE}</p>` : ""}
      ${q && q.customs && p.price ? `<p class="body-sm mt-12"><strong style="font-weight:500">About ${eur(p.price + q.price + swissVat(p.price + q.price))}</strong> · estimated total delivered to Switzerland</p>
      <p class="caption t2 mt-4">${eur(p.price)} for the piece, ${eur(q.price)} shipping and about ${eur(swissVat(p.price + q.price))} Swiss import VAT (8.1%), paid on delivery. No customs duty on furniture and lighting. ${p.offer ? "Before any offer. " : ""}Swiss customs sets the final VAT amount.</p>` : ""}
      <p class="caption t2 mt-8">${q ? `Tariffs based on the crate (${p.kg} kg). ` : ""}Fully insured in transit, up to the full order value. Free collection from Valencia.</p>
      <p class="caption mt-8"><strong style="font-weight:500">48-hour inspection window.</strong> Signing for delivery does not end your cover: you have 48 hours to open the crate, inspect the piece and send us photos of any damage.</p>
      <p class="caption t2 mt-8">Changed your mind? You have 14 days from delivery to return the piece, including from Switzerland. Return shipping is on you. <a href="about.html#faq-delivery">Delivery and returns</a></p>
    </div>`;
  }

  function conditionMini() {
    const g = gradePeek, c = CONDITION[g];
    return `<div class="cond-mini">
      <div class="cond-mini__head"><span class="body-sm" style="font-weight:500">Condition ${p.condition} / 5</span><button type="button" class="link link--sm" data-act="cond">Full scale ${icon("info", "icon icon--sm")}</button></div>
      <div class="cond-mini__bar" role="radiogroup" aria-label="Condition scale, tap a grade to read what it means">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === g}" class="${i <= p.condition ? "is-on" : ""} ${i === g ? "is-peek" : ""}" data-grade="${i}" aria-label="${i}: ${CONDITION[i].label}${i === p.condition ? ", this piece" : ""}"><span>${i}</span></button>`).join("")}</div>
      <p class="caption mt-8" aria-live="polite"><strong style="font-weight:500">Grade ${g} · ${c.label}${g === p.condition ? " · this piece" : ""}</strong><br>What it means for you: ${c.buyer}</p>
      ${p.makersMark ? `<p class="caption mt-8 mark-line">${icon("checkCircle", "icon icon--sm")}<span>Original maker's label under the seat${p.makersMark.photo ? ", photographed below" : ", shown in a video viewing"}.</span></p>` : `<p class="caption t2 mt-8">Maker's mark: checked during inspection</p>`}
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
            <div class="mt-8 head-status">${statusLine(st)}</div>
            <div class="mt-16" id="cond-mini">${conditionMini()}</div>
          </div>
          <div class="details__block" style="padding-top:0">${priceHTML(st)}</div>
          <div class="details__block" style="padding-top:0" id="actions">${actionsHTML(st)}</div>
          ${deliveryHTML(st)}
          ${inspectionHTML()}
          <dl class="specs mt-24">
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

      ${drawing()}

      <section class="section" id="condition" aria-label="Condition report" style="scroll-margin-top:100px">
        <div class="condition-sect">
          <div>${conditionBlock(p.condition)}
            <p class="body-lg mt-24">${esc(p.conditionText)}</p>
            <p class="body-sm t2 mt-16">${p.flaws ? "Every mark we found is photographed here. " : ""}If the piece arrives different from this report, we collect it at our cost and refund you in full.</p></div>
          ${p.flaws ? `<div class="flaws">${p.flaws.map((fl, i) => `<figure><button type="button" data-flaw="${i}" aria-label="View flaw photo ${i + 1} full screen: ${esc(fl.caption)}"><img src="${fl.src}" alt="${esc(fl.caption)}" loading="lazy"></button><figcaption>${String(i + 1).padStart(2, "0")} &nbsp;${esc(fl.caption)}</figcaption></figure>`).join("")}</div>`
            : `<div class="side-note"><p class="body-sm">Flaw photos</p><p class="caption t2 mt-8">Close-ups of every mark are sent on request and shown live in a video viewing.</p></div>`}
        </div>
      </section>

      <section class="section" aria-labelledby="prov-title">
        <div class="prov">
          <h2 class="h3" id="prov-title">Provenance and authenticity</h2>
          <div class="stack-16">${p.provenance ? `<p class="body-lg">${esc(p.provenance)}</p><p class="body-sm t2">Authenticity: ${esc(p.authenticity)}</p><p class="caption t2">${esc(p.source)}</p>`
            : `<p class="body-lg">From a private collection.</p><p class="body-sm t2">Authenticity checked at inspection against the maker's documented production. Any further history we hold is shared on request.</p>`}</div>
        </div>
      </section>

      <section class="section" id="similar" aria-labelledby="sim-title" style="scroll-margin-top:100px">
        <div class="section-head"><h2 class="h2" id="sim-title">Similar pieces</h2><a class="link" href="collection.html?type=${p.type}">All ${p.type.toLowerCase()}</a></div>
        <div class="cards">${similar.map(x => card(x)).join("")}</div>
      </section>`;
  }

  function lightbox(list, start, opener) {
    let i = start, zoom = false;
    const GL = Object.fromEntries(GROUPS);
    const { el } = overlay(`<div class="lightbox" aria-labelledby="lb-title">
      <div class="lightbox__top"><p id="lb-title" class="body-sm"><span data-i></span> · ${esc(p.title)} · <span class="t2" data-g></span></p>
        <div style="display:flex;gap:8px;align-items:center"><button class="link link--sm" data-zoom aria-pressed="false">Zoom in</button><button class="icon-btn" data-close aria-label="Close full screen view">${icon("close")}</button></div></div>
      <div class="lightbox__stage"><img data-img alt="">
        ${list.length > 1 ? `<button class="lightbox__nav lightbox__nav--prev" data-nav="-1" aria-label="Previous photo">${icon("left")}</button><button class="lightbox__nav lightbox__nav--next" data-nav="1" aria-label="Next photo">${icon("right")}</button>` : ""}</div>
      ${list.length > 1 ? `<div class="lightbox__thumbs">${list.map((im, k) => `<button data-k="${k}" aria-label="Photo ${k + 1}"><img src="${im.src}" alt=""></button>`).join("")}</div>` : ""}
    </div>`, { label: "Photo viewer", returnFocus: opener });
    const img = $("[data-img]", el), zb = $("[data-zoom]", el);
    const setZoom = (on, ev) => {
      zoom = on; img.classList.toggle("is-zoomed", on); zb.textContent = on ? "Zoom out" : "Zoom in"; zb.setAttribute("aria-pressed", String(on));
      if (on && ev) origin(ev); if (!on) img.style.transformOrigin = "50% 50%";
    };
    const origin = (ev) => { const r = img.getBoundingClientRect(); const x = ((ev.clientX ?? r.left + r.width / 2) - r.left) / r.width * 100, y = ((ev.clientY ?? r.top + r.height / 2) - r.top) / r.height * 100; img.style.transformOrigin = `${Math.max(0, Math.min(100, x))}% ${Math.max(0, Math.min(100, y))}%`; };
    const show = () => {
      setZoom(false); const it = list[i];
      img.src = it.src; img.alt = it.alt || "";
      $("[data-i]", el).textContent = `${i + 1} / ${list.length}`;
      $("[data-g]", el).textContent = GL[it.group] || "";
      $$("[data-k]", el).forEach(b => b.setAttribute("aria-current", String(+b.dataset.k === i)));
    };
    show();
    img.addEventListener("click", (e) => setZoom(!zoom, e));
    img.addEventListener("mousemove", (e) => { if (zoom) origin(e); });
    zb.addEventListener("click", () => setZoom(!zoom));
    el.addEventListener("click", (e) => {
      const n = e.target.closest("[data-nav]"); if (n) { i = (i + +n.dataset.nav + list.length) % list.length; show(); }
      const k = e.target.closest("[data-k]"); if (k) { i = +k.dataset.k; show(); }
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { i = (i + 1) % list.length; show(); }
      if (e.key === "ArrowLeft") { i = (i - 1 + list.length) % list.length; show(); }
      if (e.key === "+" || e.key === "=") setZoom(true);
      if (e.key === "-") setZoom(false);
    });
    let x0 = null;
    el.addEventListener("touchstart", (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    el.addEventListener("touchend", (e) => { if (x0 == null || zoom) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { i = (i + (dx < 0 ? 1 : -1) + list.length) % list.length; show(); } x0 = null; });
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
      <div class="dialog__head"><h2 class="h3" id="eq-title">${notify ? "Notify me" : "Ask a specialist"}</h2><button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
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
      if (k === "cond") conditionDialog(a);
      if (k === "video") videoViewing(a);
      if (k === "share") share();
    }
    const tb = e.target.closest("[data-tab]"); if (tb) { tab = tb.dataset.tab; paintGallery(); $(`[data-tab="${tab}"]`).focus(); }
    const g = e.target.closest("[data-open]"); if (g) lightbox(currentList(), +g.dataset.open, g);
    const fl = e.target.closest("[data-flaw]"); if (fl) lightbox(p.flaws.map(x => ({ src: x.src, alt: x.caption, group: "flaws" })), +fl.dataset.flaw, fl);
    const c = e.target.closest("[data-country]"); if (c) { country = c.dataset.country; store.state.delivery.country = country; store.save(); const y = scrollY; render(); scrollTo(0, y); $(`[data-country="${country}"]`).focus(); }
    const gr = e.target.closest("[data-grade]"); if (gr) { gradePeek = +gr.dataset.grade; $("#cond-mini").innerHTML = conditionMini(); $(`[data-grade="${gradePeek}"]`).focus(); }
  });
  root.addEventListener("keydown", (e) => {
    const mk = e.target.closest("g.mark"); if (mk && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); mk.dispatchEvent(new MouseEvent("click", { bubbles: true })); return; }
    const gr = e.target.closest("[data-grade]");
    if (gr && ["ArrowRight", "ArrowLeft"].includes(e.key)) { e.preventDefault(); gradePeek = Math.min(5, Math.max(1, gradePeek + (e.key === "ArrowRight" ? 1 : -1))); $("#cond-mini").innerHTML = conditionMini(); $(`[data-grade="${gradePeek}"]`).focus(); return; }
    const c = e.target.closest("[data-country]"); if (!c || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const all = $$("[data-country]"); const i = all.indexOf(c) + (e.key === "ArrowRight" ? 1 : -1);
    const n = all[(i + all.length) % all.length]; n.click();
  });

  render();
  document.addEventListener("rf:sim", render);
  setInterval(() => { const el = $("[data-left]"); if (el) el.textContent = fmtLeft(store.timeLeft()); }, 30000);
})();
