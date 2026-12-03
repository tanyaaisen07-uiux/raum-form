(function () {
  const { $, esc, eur, icon, byId, products, store, statusOf, fmtLeft, offerFor, card, alertBox, overlay, toast, CONDITION } = window.RF;
  const root = $("#cart-root");
  const DELIVERY_ES = 180;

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
    if (ist === "sold") return alertBox({ type: "error", role: "alert", title: "This piece has been sold", body: "Another buyer completed the purchase. Nothing was charged to you. Remove it to continue, or see similar pieces below.", actions: `<button class="link link--sm" data-remove="${id}">Remove from cart</button><a class="link link--sm" href="collection.html?type=${p.type}">Similar ${p.type.toLowerCase()}</a>` });
    return `<div class="stack-16">${alertBox({ type: "info", title: "Not reserved", body: "This piece is in your cart but not held for you. Another buyer can reserve or buy it until you reserve it. Checkout opens once it is reserved." })}
      <button class="btn btn--secondary" data-reserve="${id}">Reserve free for 48 hours</button></div>`;
  }

  function itemHTML(id) {
    const p = byId(id), ist = itemState(id);
    const off = offerFor(p);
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
        ${blocked ? `<span class="price">${ist === "sold" ? "Sold" : "Unavailable"}</span>` : off ? `<span class="caption t2 strike">${eur(p.price)}</span><span class="now">${eur(p.price - off)}</span><span class="meta accent">First-order offer · −20%</span>` : `<span class="now">${eur(p.price)}</span>`}
      </div>
    </div>`;
  }

  function summary(ids, { reservedFlow }) {
    const items = ids.map(byId);
    const sub = items.reduce((a, p) => a + p.price, 0);
    const off = items.reduce((a, p) => a + offerFor(p), 0);
    const del = items.length * DELIVERY_ES;
    const total = sub - off + del;
    return { sub, off, del, total, html: `<section class="summary" aria-labelledby="sum-title">
      <h2 class="h3" id="sum-title">Your order</h2>
      ${items.map(p => `<div class="summary__piece"><img src="${p.card}" alt=""><div><p class="meta t2">${esc(p.ref)} · ${esc(p.designer)}</p><p class="body-sm">${esc(p.title)}</p>
        <p class="caption">${offerFor(p) ? `<span class="strike t2">${eur(p.price)}</span> <span class="accent">${eur(p.price - offerFor(p))}</span>` : eur(p.price)}</p></div></div>`).join("")}
      <dl class="summary__rows">
        <div class="summary__row"><dt>Subtotal</dt><dd>${eur(sub)}</dd></div>
        ${off ? `<div class="summary__row summary__row--offer is-pending"><dt>First-order offer · −20%</dt><dd>−${eur(off)}</dd></div>` : ""}
        <div class="summary__row"><dt>Delivery · Spain (illustrative)</dt><dd>${eur(del)}</dd></div>
        <div class="summary__row"><dt>VAT</dt><dd>Included</dd></div>
      </dl>
      <div class="summary__total"><span>Total</span><span class="price-lg">${eur(total)}</span></div>
      <p class="summary__note">${off ? `Applies if this is your first order; confirmed with your email at the Contact step. Without the offer the total is ${eur(sub + del)}. Offers are not combined.` : "Offers are not combined."}</p>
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
    const sm = sumIds.length ? summary(sumIds, { reservedFlow: !!reservedId }) : null;

    root.innerHTML = `<div class="two-col">
      <div>
        ${ids.map(itemHTML).join("")}
        ${reservedId && others.some(id => itemState(id) === "not-reserved" || itemState(id) === "expired") ? `<p class="caption t2 mt-16">Only the reserved piece goes to checkout. Other pieces stay in your cart, not held; each customer can hold one piece at a time.</p>` : ""}
        <a class="link mt-16" href="collection.html">Continue browsing</a>
      </div>
      <div class="two-col__side">
        ${sm ? sm.html : ""}
        ${canCheckout ? `<a class="btn btn--primary btn--block" href="checkout.html">Proceed to checkout</a>`
          : `<button class="btn btn--primary btn--block" disabled aria-describedby="co-note">Proceed to checkout</button><p class="caption t2" id="co-note">${purchasable.length ? "Reserve the piece to continue. It's free and holds it for 48 hours." : "Remove unavailable pieces to continue."}</p>`}
        <p class="caption t2">France, Germany and Switzerland: delivery calculated at checkout. Other destinations: <a href="contact.html">contact us</a> for a delivery quote.</p>
      </div>
    </div>
    ${sm ? `<div class="summary-bar"><div><p class="caption t2">Total</p><p class="price">${eur(sm.total)}</p></div>${canCheckout ? `<a class="btn btn--primary" href="checkout.html">Checkout</a>` : `<button class="btn btn--primary" disabled>Reserve to continue</button>`}</div>` : ""}`;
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

  root.addEventListener("click", (e) => {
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
