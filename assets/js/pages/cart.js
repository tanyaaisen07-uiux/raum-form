(function () {
  const { $, $$, esc, eur, icon, byId, products, store, statusOf, fmtLeft, offerFor, previewOffer, shipQuote, swissVat, EU_RULE, OTHER_RULE, SHIP_COUNTRIES, card, alertBox, overlay, toast, CONDITION } = window.RF;
  const root = $("#cart-root");

  function itemState(id) {
    const st = statusOf(id);
    const s = store.state;
    if (st === "sold") return "sold";
    if (st === "reserved-you") return "reserved-you";
    if (st === "reserved") return "taken";
    if (s.expiredNotice === id) return "expired";
    return "not-reserved";
  }

  function stateBlock(id, ist) {
    const p = byId(id);
    if (ist === "reserved-you") {
      const left = store.timeLeft(), warn = left < 3600000;
      return `<div class="timer ${warn ? "timer--warning" : ""}">${icon(warn ? "warning" : "clock")}<div>
        <p class="timer__title">Reserved for you · <span data-left>${fmtLeft(left)}</span></p>
        <p class="timer__body">${warn ? "Less than an hour left. Complete checkout before it ends, or the piece returns to the collection." : "Free reservation. Complete checkout before it ends."}</p>
        <div class="alert__actions"><button class="link link--sm" data-cancel>Cancel reservation</button></div></div></div>`;
    }
    if (ist === "expired") return alertBox({ type: "warning", title: "Your reservation has ended", body: "The piece is available again, but no longer held for you. Reserve it again to check out.", actions: `<button class="btn btn--secondary" data-reserve="${id}" style="height:44px">Reserve again, free for 48 hours</button>` });
    if (ist === "taken") return alertBox({ type: "error", title: "Reserved by another buyer", body: "Another buyer is holding this piece. It can't be checked out now. If they don't buy it within 48 hours, it returns to the collection.", actions: `<a class="link link--sm" href="product.html?id=${id}">View piece</a><button class="link link--sm" data-remove="${id}">Remove</button>` });
    if (ist === "sold") return alertBox({ type: "error", role: "alert", title: "This piece has been sold", body: "Another buyer completed the purchase. Nothing was charged to you. Remove it to continue, or see similar pieces.", actions: `<button class="link link--sm" data-remove="${id}">Remove from cart</button><a class="link link--sm" href="collection.html?type=${p.type}">Similar ${p.type.toLowerCase()}</a>` });
    return `<div class="stack-16">${alertBox({ type: "info", title: "Not reserved", body: "This piece is in your cart but not held for you. Another buyer can reserve or buy it until you reserve it. Checkout opens once it is reserved." })}
      <button class="btn btn--secondary" data-reserve="${id}">Reserve free for 48 hours</button></div>`;
  }

  function itemHTML(id) {
    const p = byId(id), ist = itemState(id);
    const po = previewOffer(p), off = offerFor(p, po.rate);
    const blocked = ist === "sold" || ist === "taken";
    return `<div class="cart-item ${blocked ? "is-blocked" : ""}">
      <div class="cart-item__state">${stateBlock(id, ist)}</div>
      <a class="cart-item__img" href="product.html?id=${id}" tabindex="-1" aria-hidden="true"><img src="${p.card}" alt=""></a>
      <div class="cart-item__info">
        <p class="meta t2">${esc(p.ref)} · ${esc(p.country)} · ${p.year}</p>
        <a class="title" href="product.html?id=${id}">${esc(p.title)}</a>
        <p class="caption t2">${esc(p.designer)}</p>
        <p class="caption t2">Condition ${p.condition} / 5 · ${CONDITION[p.condition].label}</p>
        <div><button class="link link--sm" data-remove="${id}" aria-label="Remove ${esc(p.title)} from cart">Remove</button></div>
      </div>
      <div class="cart-item__price">
        ${blocked ? `<span class="price">${ist === "sold" ? "Sold" : "Unavailable"}</span>` : off ? `<span class="caption t2 strike">${eur(p.price)}</span><span class="now">${eur(p.price - off)}</span><span class="meta accent">${po.kind === "first" ? "Welcome offer · −20%" : "Subscriber offer · −15%"}</span>` : `<span class="now">${eur(p.price)}</span>`}
      </div>
    </div>`;
  }

  function deliveryBox(items) {
    const d = store.state.delivery;
    const qs = items.map(p => shipQuote(p, d.country));
    const known = !!qs[0];
    const ship = known ? qs.reduce((a, q) => a + q.price, 0) : 0, wg = known ? qs.reduce((a, q) => a + q.wg, 0) : 0;
    return `<section class="summary deliv-calc" aria-labelledby="dc-title">
      <h2 class="h4" id="dc-title">Delivery in a wooden crate</h2>
      <p class="caption t2 mt-4" id="dc-country-l">Ship to</p>
      <div class="chips mt-8" role="radiogroup" aria-labelledby="dc-country-l">${SHIP_COUNTRIES.map(c => `<button type="button" class="chip" role="radio" aria-checked="${d.country === c}" data-ship="${c}">${c}</button>`).join("")}</div>
      ${known ? `<p class="body-sm mt-12"><strong style="font-weight:500">Crate shipping · ${eur(ship)}</strong><br><span class="t2">${qs[0].days} · crated and fully insured in transit</span></p>
      <label class="check mt-8"><input type="checkbox" data-white ${d.white ? "checked" : ""}><span><strong style="font-weight:500">White-glove · +${eur(wg)}</strong><br><span class="caption t2">Carried into the room you choose, unpacked and placed; we take the crate away. Worth it for heavy chairs and sideboards.</span></span></label>` : `<p class="body-sm mt-12">We deliver across Europe. <a href="contact.html">Contact us for a quote</a>.</p>`}
      ${known && qs[0].customs ? `<p class="caption mt-8">${icon("info", "icon icon--sm")} Swiss import VAT (8.1%) is charged on delivery and is not included. No customs duty on furniture and lighting.</p>` : `<p class="caption t2 mt-8">${known ? EU_RULE : OTHER_RULE}</p>`}
      <p class="caption t2 mt-8">${known ? `Tariffs calculated from the crate weight (${items.map(p => p.kg + " kg").join(", ")}). ` : ""}Free collection from Valencia: choose it at checkout.</p>
    </section>`;
  }

  function summary(ids) {
    const items = ids.map(byId);
    const d = store.state.delivery;
    const sub = items.reduce((a, p) => a + p.price, 0);
    const offs = items.map(p => { const po = previewOffer(p); return { po, v: offerFor(p, po.rate) }; });
    const off = offs.reduce((a, o) => a + o.v, 0);
    const kind = (offs.find(o => o.v) || {}).po?.kind;
    const qs = items.map(p => shipQuote(p, d.country));
    const known = !!qs[0];
    const ship = known ? qs.reduce((a, q) => a + q.price, 0) : 0, wg = known && d.white ? qs.reduce((a, q) => a + q.wg, 0) : 0;
    const total = sub - off + ship + wg;
    const totalText = known ? eur(total) : `${eur(total)} + delivery`;
    return { sub, off, total, totalText, html: `<section class="summary" aria-labelledby="sum-title">
      <h2 class="h3" id="sum-title">Your order</h2>
      ${items.map((p, i) => `<div class="summary__piece"><img src="${p.card}" alt=""><div><p class="meta t2">${esc(p.ref)} · ${esc(p.designer)}</p><p class="body-sm">${esc(p.title)}</p>
        <p class="caption">${offs[i].v ? `<span class="strike t2">${eur(p.price)}</span> <span class="accent">${eur(p.price - offs[i].v)}</span>` : eur(p.price)}</p></div></div>`).join("")}
      <dl class="summary__rows">
        <div class="summary__row"><dt>Subtotal</dt><dd>${eur(sub)}</dd></div>
        ${off ? `<div class="summary__row summary__row--offer ${kind === "first" ? "is-pending" : ""}"><dt>${kind === "first" ? "Welcome offer · −20%" : "Subscriber offer · −15%"}</dt><dd>−${eur(off)}</dd></div>` : ""}
        <div class="summary__row"><dt>${known ? "Crate shipping" : "Delivery"} · ${esc(d.country)}</dt><dd>${known ? eur(ship) : "Quote by email"}</dd></div>
        ${wg ? `<div class="summary__row"><dt>White-glove</dt><dd>${eur(wg)}</dd></div>` : ""}
        ${known && qs[0].customs ? `<div class="summary__row"><dt>Swiss import VAT, on delivery</dt><dd>About&nbsp;${eur(swissVat(total))}</dd></div>` : ""}
        <div class="summary__row"><dt>VAT</dt><dd>Included</dd></div>
      </dl>
      <div class="summary__total"><span>Total</span><span class="price-lg">${totalText}</span></div>
      <p class="summary__note">${off ? (kind === "first" ? `Welcome offer · 20% off, shown before payment. It applies if your email has no completed order with us; we check it at the Contact step. Without it the total is ${eur(total + off)}${known ? "" : " + delivery"}. Offers are never combined.` : `Subscriber offer · 15% off: you have ordered before, and your active newsletter subscription gives 15% on one eligible purchase. Offers are never combined.`) : !known ? "Delivery is not in this total yet: we send you a quote before you pay." : "No hidden costs: this total is what you pay at checkout, before any import VAT outside the EU."}</p>
    </section>` };
  }

  function render() {
    store.checkExpiry();
    const s = store.state;
    const ids = s.cart.filter(byId);
    $("#cart-count").textContent = ids.length ? `${ids.length} ${ids.length === 1 ? "piece" : "pieces"}` : "";
    document.body.classList.remove("has-summary-bar");
    if (!ids.length) {
      const fresh = products.filter(p => statusOf(p.id) === "available").slice(0, 4);
      root.innerHTML = `<div class="empty" style="border-top:0">
          <h2 class="h3">Your cart is empty</h2>
          <p class="t2 mt-12">Pieces you add appear here. Adding a piece doesn't hold it; reserve it free for 48 hours when you're ready.</p>
          <div class="btn-row mt-24"><a class="btn btn--primary" href="collection.html">Browse the collection</a><a class="link" href="about.html#faq-reservations">How reservations work</a></div></div>
        <section class="section" aria-labelledby="av-title"><div class="section-head"><h2 class="h3" id="av-title">Available now</h2><a class="link" href="collection.html?available=1">View all</a></div><div class="cards">${fresh.map(p => card(p)).join("")}</div></section>`;
      return;
    }
    const reservedId = ids.find(id => itemState(id) === "reserved-you");
    const purchasable = ids.filter(id => !["sold", "taken"].includes(itemState(id)));
    const others = ids.filter(id => id !== reservedId);
    const sumIds = reservedId ? [reservedId] : purchasable;
    const canCheckout = !!reservedId;
    const sm = sumIds.length ? summary(sumIds) : null;

    root.innerHTML = `<div class="two-col">
      <div>
        ${ids.map(itemHTML).join("")}
        ${reservedId && others.some(id => itemState(id) === "not-reserved" || itemState(id) === "expired") ? `<p class="caption t2 mt-16">Only the reserved piece goes to checkout. Other pieces stay in your cart, not held; each customer can hold one piece at a time.</p>` : ""}
        <a class="link mt-16" href="collection.html">Continue browsing</a>
      </div>
      <div class="two-col__side">
        ${sumIds.length ? deliveryBox(sumIds.map(byId)) : ""}
        ${sm ? sm.html : ""}
        ${canCheckout ? `<a class="btn btn--primary btn--block" href="checkout.html">Proceed to checkout</a>`
          : `<button class="btn btn--primary btn--block" disabled aria-describedby="co-note">Proceed to checkout</button><p class="caption t2" id="co-note">${purchasable.length ? "Reserve the piece to continue. It's free and holds it for 48 hours." : "Remove unavailable pieces to continue."}</p>`}
      </div>
    </div>
    ${sm ? `<div class="summary-bar"><div><p class="caption t2">Total</p><p class="price">${sm.totalText}</p></div>${canCheckout ? `<a class="btn btn--primary" href="checkout.html">Checkout</a>` : `<button class="btn btn--primary" disabled>Reserve to continue</button>`}</div>` : ""}`;
    if (sm) document.body.classList.add("has-summary-bar");
  }

  function reserve(id, replace) {
    const r = store.reserve(id, { replace });
    if (r.ok) { render(); toast("Reserved for you for 48 hours. Checkout is open."); return; }
    if (r.reason === "has-other") {
      const cur = byId(r.current), p = byId(id);
      const { el, close } = overlay(`<div class="scrim scrim--center"><div class="dialog" aria-labelledby="rv-title">
        <div class="dialog__head"><h2 class="h3" id="rv-title">You already hold a piece</h2><button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
        <div class="dialog__body"><p class="t2">${esc(cur.title)} is reserved for you. Each customer can hold one piece at a time. Release it and reserve ${esc(p.title)} instead?</p>
        <div class="btn-row mt-24"><button class="btn btn--primary" data-yes>Release and reserve</button><button class="link" data-close>Keep current reservation</button></div></div></div></div>`, { label: "Reservation" });
      $("[data-yes]", el).addEventListener("click", () => { close(); reserve(id, true); });
      return;
    }
    render(); toast("This piece can't be reserved right now.");
  }

  root.addEventListener("change", (e) => { if (e.target.matches("[data-white]")) { store.state.delivery.white = e.target.checked; store.save(); render(); $("[data-white]").focus(); } });
  root.addEventListener("click", (e) => {
    const sh = e.target.closest("[data-ship]"); if (sh) { store.state.delivery.country = sh.dataset.ship; store.save(); render(); $(`[data-ship="${sh.dataset.ship}"]`).focus(); return; }
    const r = e.target.closest("[data-reserve]"); if (r) reserve(r.dataset.reserve, false);
    const rm = e.target.closest("[data-remove]"); if (rm) { const p = byId(rm.dataset.remove); store.removeFromCart(rm.dataset.remove); render(); toast(`${esc(p.title)} removed from your cart.`); }
    if (e.target.closest("[data-cancel]")) { store.cancelReservation(); render(); toast("Reservation cancelled. The piece stays in your cart, not held."); }
  });

  // Banner when sent back from checkout
  if (new URLSearchParams(location.search).get("ended") === "1") setTimeout(() => toast("Your reservation has ended. Reserve the piece again if it's still available."), 300);

  render();
  document.addEventListener("rf:sim", render);
  setInterval(() => { const el = $("[data-left]"); if (el) el.textContent = fmtLeft(store.timeLeft()); if (store.checkExpiry()) render(); }, 30000);
})();
