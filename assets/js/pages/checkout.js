(function () {
  const { $, $$, esc, eur, icon, byId, products, store, statusOf, fmtLeft, offerFor, previewOffer, shipQuote, swissVat, EU_RULE, OTHER_RULE, OFFER_RATE, SUB_RATE, card, alertBox, toast, validate, setError, isEmail, CONDITION } = window.RF;
  const main = $("#co-main"), side = $("#co-side"), bar = $("#co-bar");
  const KEY = "rf_checkout_v1";
  const STEPS = ["contact", "delivery", "payment", "review"];
  const NAMES = { contact: "Contact", delivery: "Delivery", payment: "Payment", review: "Review" };
  const COUNTRIES = { Spain: { pc: /^\d{5}$/, ex: "46004" }, France: { pc: /^\d{5}$/, ex: "75004" }, Germany: { pc: /^\d{5}$/, ex: "10115" }, Switzerland: { pc: /^\d{4}$/, ex: "8001" } };

  let co;
  try { co = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { co = null; }
  const fresh = () => ({ contact: {}, offer: "pending", delivery: { country: store.state.delivery.country || "Spain", method: "ship", white: !!store.state.delivery.white }, payment: { method: "card", billingSame: true }, max: 0, id: null });
  const r = store.state.reservation;
  if (!co || !r || co.id !== r.id) co = fresh();
  if (r) co.id = r.id;
  if (co.delivery.method === "white") co.delivery.method = "ship";
  const saveCo = () => sessionStorage.setItem(KEY, JSON.stringify(co));

  let step = STEPS.includes(location.hash.slice(1)) ? location.hash.slice(1) : STEPS[Math.min(co.max, 3)];
  if (STEPS.indexOf(step) > co.max) step = STEPS[co.max];
  let review = { phase: "idle" }; // idle | processing | failed | network | checking | expired | sold

  // ---------- guards ----------
  function guard() {
    store.checkExpiry();
    const s = store.state;
    if (!s.reservation) {
      if (s.expiredNotice) { main.innerHTML = expiredHTML(byId(s.expiredNotice)); side.innerHTML = ""; return false; }
      main.innerHTML = `<div class="empty" style="border-top:0;padding-top:48px"><h1 class="h2">Nothing to check out yet</h1><p class="t2 mt-12">Checkout opens for a reserved piece. Reserve a piece free for 48 hours from its page or your cart.</p><div class="btn-row mt-24"><a class="btn btn--primary" href="cart.html">Go to cart</a><a class="link" href="collection.html">Browse the collection</a></div></div>`;
      side.innerHTML = ""; bar.hidden = true; document.body.classList.remove("has-summary-bar");
      return false;
    }
    return true;
  }
  function expiredHTML(p) {
    return `<div style="padding-top:40px">${alertBox({ type: "error", role: "alert", title: "Your reservation has ended", body: `${p ? esc(p.title) + " is" : "The piece is"} no longer held for you, so the order can't be placed. Nothing was charged. If it's still available, you can reserve it again from your cart.` })}
      <div class="btn-row mt-24"><a class="btn btn--primary" href="cart.html?ended=1">Back to cart</a><a class="link" href="collection.html">Browse the collection</a></div></div>`;
  }

  // ---------- money ----------
  function offerInfo() {
    const p = byId(co.id);
    if (!p.offer) return { kind: null, rate: 0 };
    if (co.offer === "applied") return { kind: "first", rate: OFFER_RATE };
    if (co.offer === "sub") return { kind: "sub", rate: SUB_RATE };
    if (co.offer === "pending") return previewOffer(p);
    return { kind: null, rate: 0 };
  }
  function money() {
    const p = byId(co.id);
    const oi = offerInfo(), off = offerFor(p, oi.rate);
    const c = co.delivery.country || "Spain";
    const method = co.delivery.method || "ship";
    const q = shipQuote(p, c);
    const rows = [];
    let del = 0, delKnown = true;
    if (method === "collect") rows.push(["Collection · Valencia warehouse", "Free"]);
    else if (!q) { delKnown = false; rows.push([`Delivery · ${c}`, "Quote by email"]); }
    else {
      del = q.price; rows.push([`Crate shipping · ${c}`, eur(q.price)]);
      if (co.delivery.white) { del += q.wg; rows.push(["White-glove", eur(q.wg)]); }
      if (q.customs) rows.push(["Swiss import VAT, on delivery", `About&nbsp;${eur(swissVat(p.price - off + del))}`]);
    }
    const total = p.price - off + del;
    return { p, oi, off, del, q, rows, delKnown, total, totalText: delKnown ? eur(total) : `${eur(total)} + delivery` };
  }

  function summaryHTML(done) {
    const m = money(); const p = m.p;
    const pending = co.offer === "pending" && m.oi.kind === "first";
    const offLabel = m.oi.kind === "sub" ? "Subscriber offer · −15%" : "Welcome offer · −20%";
    const note = done ? (m.off ? `Paid · ${m.oi.kind === "sub" ? "subscriber" : "welcome"} offer used. Offers are not combined.` : "Paid. Offers are not combined.")
      : co.offer === "applied" ? `Welcome offer applied · 20% off. Reason: no completed order for this email. Offers are never combined.`
      : co.offer === "sub" ? `Subscriber offer applied · 15% off. Reason: you have ordered before; your active subscription gives 15% on one eligible purchase.`
      : co.offer === "not-eligible" ? `No offer on this order: this email has a completed order and no active subscriber code.`
      : m.off ? `Welcome offer · 20% off if your email has no completed order; we confirm it at the Contact step, before payment. Without it the total is ${m.delKnown ? eur(m.total + m.off) : eur(p.price) + " + delivery"}.` : "Offers are never combined.";
    return `<section class="summary" aria-labelledby="sum-title"><h2 class="h3" id="sum-title">Your order</h2>
      <div class="summary__piece"><img src="${p.card}" alt=""><div><p class="meta t2">${esc(p.ref)} · ${esc(p.designer)}</p><p class="body-sm">${esc(p.title)}</p>
        <p class="caption">${m.off ? `<span class="strike t2">${eur(p.price)}</span> <span class="accent">${eur(p.price - m.off)}</span>` : eur(p.price)}</p></div></div>
      <dl class="summary__rows">
        <div class="summary__row"><dt>Subtotal</dt><dd>${eur(p.price)}</dd></div>
        ${m.off ? `<div class="summary__row summary__row--offer ${pending ? "is-pending" : ""}"><dt>${offLabel}</dt><dd>−${eur(m.off)}</dd></div>` : ""}
        ${m.rows.map(([k, v]) => `<div class="summary__row"><dt>${k}</dt><dd>${v}</dd></div>`).join("")}
        <div class="summary__row"><dt>VAT</dt><dd>Included</dd></div>
      </dl>
      <div class="summary__total"><span>Total</span><span class="price-lg">${m.totalText}</span></div>
      <p class="summary__note">${note}</p></section>`;
  }

  function stepperHTML() {
    const cur = STEPS.indexOf(step);
    return `<nav aria-label="Checkout steps"><ol class="stepper">${STEPS.map((s, i) => {
      const state = i < cur ? "is-done" : i === cur ? "is-current" : "is-next";
      const lbl = i < cur ? "Done" : i === cur ? "Now" : "Next";
      const inner = `<span class="n">0${i + 1} · ${lbl}</span><span class="name">${NAMES[s]}</span>`;
      const clickable = i !== cur && i <= co.max;
      return `<li class="${state}" ${i === cur ? 'aria-current="step"' : ""}>${clickable ? `<button type="button" data-go="${s}">${inner}</button>` : inner}</li>`;
    }).join("")}</ol></nav>`;
  }

  function timerHTML() {
    const left = store.timeLeft(), warn = left < 3600000;
    return `<div class="timer ${warn ? "timer--warning" : ""}" aria-live="polite">${icon(warn ? "warning" : "clock")}<div><p class="timer__title">Reserved for you · <span data-left>${fmtLeft(left)}</span></p><p class="timer__body">Free reservation. Complete checkout before it ends.</p></div></div>`;
  }

  const fieldHTML = (id, label, val = "", { type = "text", req = true, ac = "", help = "", im = "", ph = "" } = {}) => `<div class="field"><label for="${id}">${label}${req ? " *" : " (optional)"}</label>
    <input id="${id}" class="input" type="${type}" value="${esc(val)}" ${ac ? `autocomplete="${ac}"` : ""} ${im ? `inputmode="${im}"` : ""} ${ph ? `placeholder="${ph}"` : ""} ${help ? `aria-describedby="${id}-help"` : ""}>
    ${help ? `<p class="helper" id="${id}-help">${help}</p>` : ""}</div>`;

  // ---------- steps ----------
  function contactHTML() {
    const c = co.contact;
    return `<form id="f-contact" novalidate><div id="errsum" hidden></div>
      <h1 class="h3">Contact</h1>
      <div class="form-grid mt-24">
        <div class="span-2">${fieldHTML("c-email", "Email", c.email, { type: "email", ac: "email", help: "For your order confirmation. We also use it to check the welcome offer: it applies if this email has no completed order with us." })}</div>
        ${fieldHTML("c-first", "First name", c.first, { ac: "given-name" })}
        ${fieldHTML("c-last", "Last name", c.last, { ac: "family-name" })}
      </div>
      <p class="caption t2 mt-24">Prototype demo shortcut, not a business rule: any email counts as a new customer. Use an email containing “returning” to see the returning-customer state; subscribe in the footer to see the 15% subscriber offer chosen instead.</p>
      <div class="btn-row mt-32"><button class="btn btn--primary" type="submit">Continue to delivery</button><a class="link" href="cart.html">Back to cart</a></div></form>`;
  }

  function offerAlert() {
    const p = byId(co.id);
    if (!p.offer) return "";
    if (co.offer === "applied") return alertBox({ type: "success", title: "Welcome offer applied · 20% off", body: `Reason: ${esc(co.contact.email)} has no completed order with us, and ${esc(p.title)} is an eligible piece. Offers are never combined.` });
    if (co.offer === "sub") return alertBox({ type: "success", title: "Subscriber offer applied · 15% off", body: `Reason: ${esc(co.contact.email)} has ordered before, so the welcome offer doesn't apply. Your active newsletter subscription gives 15% on one eligible purchase; it is used with this order.` });
    if (co.offer === "not-eligible") return alertBox({ type: "info", title: "No offer on this order", body: `Reason: ${esc(co.contact.email)} has a completed order with us, so the welcome offer doesn't apply, and there is no active subscriber code. Subscribers get 15% on one eligible purchase. Not the right email? <button type="button" class="link link--sm" data-go="contact" style="min-height:0">Change email</button>` });
    return "";
  }

  function deliveryHTML() {
    const d = co.delivery, m = money();
    return `<form id="f-delivery" novalidate><div id="errsum" hidden></div>
      ${offerAlert() ? `<div class="mb-24">${offerAlert()}</div>` : ""}
      <h1 class="h3">Delivery address</h1>
      <div class="form-grid mt-24">
        <div class="span-2">${fieldHTML("d-street", "Street and number", d.street, { ac: "address-line1" })}</div>
        <div class="span-2">${fieldHTML("d-apt", "Apartment, floor", d.apt, { req: false, ac: "address-line2" })}</div>
        ${fieldHTML("d-pc", "Postcode", d.postcode, { ac: "postal-code", im: "numeric" })}
        ${fieldHTML("d-city", "City", d.city, { ac: "address-level2" })}
        <div class="span-2 field"><label for="d-country">Country *</label>
          <select id="d-country" class="select" autocomplete="country-name" aria-describedby="d-country-help">${["Spain", "France", "Germany", "Switzerland", "Other country"].map(c => `<option ${d.country === c ? "selected" : ""}>${c}</option>`).join("")}</select>
          <p class="helper" id="d-country-help">${m.q && m.q.customs ? "Outside the EU: import VAT is paid on delivery." : m.q ? EU_RULE : `We deliver across Europe. <a href="contact.html">Contact us for a quote</a>. ${OTHER_RULE}`}</p></div>
        <div class="span-2">${fieldHTML("d-phone", "Phone for the courier", d.phone, { type: "tel", ac: "tel", im: "tel" })}</div>
        <div class="span-2">${fieldHTML("d-notes", "Delivery instructions", d.notes, { req: false, help: "Floor, lift and door width help us plan the delivery." })}</div>
      </div>
      <h2 class="h3 mt-40" id="dm-title">Delivery method</h2>
      <div class="mt-24" role="radiogroup" aria-labelledby="dm-title">
        <div class="radio-card" role="radio" tabindex="${d.method === "ship" ? 0 : -1}" aria-checked="${d.method === "ship"}" data-method="ship"><div class="radio-card__head"><span class="radio-card__dot"></span><span class="radio-card__title">Crate shipping</span><span class="radio-card__price">${m.q ? eur(m.q.price) : "Quote by email"}</span></div>
          <p class="radio-card__body">${m.q ? `Crated and fully insured in transit. ${esc(d.country)}: ${m.q.days}. We call the day before to agree a time.` : "We deliver across Europe. For this country we send a quote by email before you pay."}</p></div>
        ${d.method === "ship" && m.q ? `<div class="radio-card__extra" style="margin:12px 0 0 0;padding:0 20px"><label class="check"><input type="checkbox" id="d-white" ${d.white ? "checked" : ""}><span><strong style="font-weight:500">Add white-glove · +${eur(m.q.wg)}</strong><br><span class="caption t2">Carried into the room you choose, unpacked and placed; we take the crate away.</span></span></label>${m.q.customs ? `<p class="caption mt-8">Swiss import VAT (8.1%) is charged on delivery and is not included. No customs duty on furniture and lighting.</p>` : ""}</div>` : ""}
        <div class="radio-card mt-16" role="radio" tabindex="${d.method === "collect" ? 0 : -1}" aria-checked="${d.method === "collect"}" data-method="collect"><div class="radio-card__head"><span class="radio-card__dot"></span><span class="radio-card__title">Collect from the warehouse</span><span class="radio-card__price">Free</span></div>
          <p class="radio-card__body">By appointment in Valencia (concept address). We wrap the piece for your car.</p></div>
      </div>
      <div class="btn-row mt-32"><button class="btn btn--primary" type="submit">Continue to payment</button><button type="button" class="link" data-go="contact">Back to contact</button></div></form>`;
  }

  function paymentHTML() {
    const pm = co.payment;
    const opt = (k, title, body, extra = "") => `<div class="radio-card" role="radio" tabindex="${pm.method === k ? 0 : -1}" aria-checked="${pm.method === k}" data-pay="${k}"><div class="radio-card__head"><span class="radio-card__dot"></span><span class="radio-card__title">${title}</span></div><p class="radio-card__body">${body}</p></div>${pm.method === k ? extra : ""}`;
    const cardFields = `<div class="radio-card__extra" style="margin:24px 0 24px 32px"><div class="form-grid">
        <div class="span-2">${fieldHTML("p-name", "Name on card", pm.name || [co.contact.first, co.contact.last].filter(Boolean).join(" "), { ac: "cc-name" })}</div>
        <div class="span-2">${fieldHTML("p-num", "Card number", pm.num || "", { ac: "cc-number", im: "numeric", ph: "1234 1234 1234 1234", help: "Demo: use 4242 4242 4242 4242. No real payment is processed." })}</div>
        ${fieldHTML("p-exp", "Expiry", pm.exp || "", { ac: "cc-exp", im: "numeric", ph: "MM / YY" })}
        ${fieldHTML("p-cvc", "Security code", pm.cvc || "", { ac: "cc-csc", im: "numeric", ph: "CVC", help: "3 digits on the back of the card." })}
      </div>
      <label class="check mt-8"><input type="checkbox" id="p-bill" ${pm.billingSame !== false ? "checked" : ""}><span>Billing address same as delivery</span></label></div>`;
    return `<form id="f-payment" novalidate><div id="errsum" hidden></div>
      <h1 class="h3" id="pm-title">Payment method</h1>
      <div class="mt-24" role="radiogroup" aria-labelledby="pm-title">
        ${opt("card", "Credit / debit card", "Visa, Mastercard.", cardFields)}
        <div class="mt-16"></div>${opt("apple", "Apple Pay", "Pay with Apple Pay on a supported device.")}
        <div class="mt-16"></div>${opt("bank", "SEPA bank transfer", "Recommended for amounts above €3,000, where card limits often block the payment. We email the bank details after you place the order; the piece stays held for you. You have 5 business days to pay.")}
      </div>
      <p class="caption t2 mt-24">Concept prototype. No real payment is processed.</p>
      <div class="btn-row mt-32"><button class="btn btn--primary" type="submit">Review order</button><button type="button" class="link" data-go="delivery">Back to delivery</button></div></form>`;
  }

  function payText() {
    const pm = co.payment;
    if (pm.method === "apple") return "Apple Pay";
    if (pm.method === "bank") return "Bank transfer · details sent by email after you place the order";
    return `Credit / debit card ending ${esc(pm.last4 || "····")}`;
  }

  function reviewHTML() {
    const p = byId(co.id), m = money(), d = co.delivery, c = co.contact;
    const st = statusOf(co.id);
    let banner = "";
    if (review.phase === "failed") banner = alertBox({ type: "error", role: "alert", title: "Payment failed", body: "Your bank declined the payment. No charge was made and the piece is still reserved for you. Try again or choose another payment method.", actions: `<button class="link link--sm" data-go="payment">Change payment method</button>` });
    if (review.phase === "network") banner = alertBox({ type: "error", role: "alert", title: "We couldn't confirm your payment", body: "The connection dropped while we were waiting for your bank. Check your order status before trying again, so you aren't charged twice.", actions: `<button class="btn btn--secondary" data-check style="height:44px">Check order status</button>` });
    if (review.phase === "checked") banner = alertBox({ type: "info", title: "No order was placed", body: "We found no payment for this order, so nothing was charged. It's safe to try again. The piece is still reserved for you." });
    if (review.phase === "sold" || st === "sold") return `<h1 class="h3">Review</h1><div class="mt-24">${alertBox({ type: "error", role: "alert", title: "This piece has just been sold", body: `${esc(p.title)} was bought by another buyer before your order was placed. Nothing was charged.` })}</div>
      <h2 class="h4 mt-40">Similar pieces you can reserve</h2><div class="cards cards--3 mt-24">${products.filter(x => x.type === p.type && statusOf(x.id) === "available").concat(products.filter(x => x.type !== p.type && statusOf(x.id) === "available")).slice(0, 3).map(x => card(x)).join("")}</div>
      <div class="btn-row mt-32"><a class="btn btn--primary" href="collection.html">Browse the collection</a><a class="link" href="cart.html">Back to cart</a></div>`;
    const processing = review.phase === "processing" || review.phase === "checking";
    return `<h1 class="sr-only">Review your order</h1>
      ${banner ? `<div class="mb-24">${banner}</div>` : ""}
      ${processing ? `<div class="processing mb-24" role="status"><span class="spinner" aria-hidden="true"></span><div><p class="body-sm" style="font-weight:500">${review.phase === "checking" ? "Checking your order status…" : "Processing payment…"}</p><p class="caption t2">Don't close or refresh this page.</p></div></div>` : ""}
      ${timerHTML()}
      <div class="review-sect mt-24"><p class="body" style="font-weight:500">Piece</p>
        <div class="cart-item" style="border:0;padding-bottom:0"><span class="cart-item__img"><img src="${p.card}" alt=""></span>
          <div class="cart-item__info"><p class="meta t2">${esc(p.ref)} · ${esc(p.country)} · ${p.year}</p><p class="title">${esc(p.title)}</p><p class="caption t2">${esc(p.designer)}</p><p class="caption t2">Condition ${p.condition} / 5 · ${CONDITION[p.condition].label}</p></div>
          <div class="cart-item__price">${m.off ? `<span class="caption t2 strike">${eur(p.price)}</span><span class="now">${eur(p.price - m.off)}</span><span class="meta accent">${m.oi.kind === "sub" ? "Subscriber offer · −15%" : "Welcome offer · −20%"}</span>` : `<span class="now">${eur(p.price)}</span>`}</div></div></div>
      <div class="review-sect"><div class="review-sect__head"><p class="body" style="font-weight:500">Contact</p><button class="link" data-go="contact" aria-label="Edit contact">Edit</button></div>
        <p>${esc(c.first)} ${esc(c.last)}</p><p>${esc(c.email)} · ${esc(d.phone)}</p></div>
      <div class="review-sect"><div class="review-sect__head"><p class="body" style="font-weight:500">Delivery</p><button class="link" data-go="delivery" aria-label="Edit delivery">Edit</button></div>
        <p>${d.method === "collect" ? "Collect from the Valencia warehouse, by appointment · Free" : `${esc(d.street)}${d.apt ? ", " + esc(d.apt) : ""}, ${esc(d.postcode)} ${esc(d.city)}, ${esc(d.country)}`}</p>
        ${d.method === "collect" ? "" : `<p>${m.q ? `Crate shipping · ${eur(m.q.price)} · ${m.q.days}${d.white ? ` · white-glove +${eur(m.q.wg)}` : ""}` : "Quote by email"}</p>`}</div>
      <div class="review-sect"><div class="review-sect__head"><p class="body" style="font-weight:500">Payment</p><button class="link" data-go="payment" aria-label="Edit payment">Edit</button></div><p>${payText()}</p></div>
      <section class="trust-block" aria-labelledby="tb-title">
        <div class="trust-block__head"><h2 id="tb-title" class="body-sm" style="font-weight:500">Before you pay</h2><span class="badge badge--muted">Included with every order</span></div>
        <ul>
          <li>${icon("checkCircle")}<span><strong>If it doesn't suit you</strong><br><span class="t2">14 days to change your mind after delivery, including in Switzerland: Raum &amp; Form is the seller on every order. If the piece differs from the condition report or is not authentic, we collect it at our cost and refund you in full.</span></span></li>
          <li>${icon("checkCircle")}<span><strong>If it is damaged in transit</strong><br><span class="t2">Fully insured in transit, up to the full order value. Signing for delivery does not end your cover: you have 48 hours to open the crate, inspect the piece and send us photos of any damage. We repair, replace or refund in full within 14 days. You deal with us, never with the carrier.</span></span></li>
          <li>${icon("checkCircle")}<span><strong>Safest way to pay a large amount</strong><br><span class="t2">For orders above €3,000 many cards hit their daily limit, so a SEPA bank transfer can be easier. Cards and Apple Pay still work. ${co.payment.method === "bank" ? "You chose bank transfer." : `<button type="button" class="link link--sm" data-go="payment" style="min-height:0">Pay by bank transfer instead</button>`}</span></span></li>
        </ul>
      </section>
      <p class="caption t2">By placing the order you agree to the terms of sale (concept project, no real order is placed).</p>
      <div class="btn-row mt-24"><button class="btn btn--primary ${processing ? "is-loading" : ""}" data-place ${processing || review.phase === "network" ? "disabled" : ""}>${m.delKnown ? `Place order · ${eur(m.total)}` : "Place order"}</button><button class="link" data-go="payment">Back to payment</button></div>`;
  }

  function successHTML(o) {
    return `<div style="padding-top:28px">
      <div class="confirm-panel" tabindex="-1" id="confirm"><p class="overline t2" style="font-size:12px">Order confirmed</p>
        <h1 class="h2 mt-8">Thank you, ${esc(o.first)}. Your order is placed.</h1>
        <p class="body-sm mt-12" style="font-weight:500">Order reference ${esc(o.ref)}</p>
        <p class="t2 mt-8">A confirmation is on its way to ${esc(o.email)} (concept prototype, no email is sent).</p></div>
      <h2 class="h3 mt-32">Payment</h2><p class="t2 mt-8">${o.method === "bank" ? "Bank transfer · we email the bank details. Your piece stays held until the 5-day payment window ends." : `${o.method === "apple" ? "Apple Pay" : "Card ending " + esc(o.last4)} · payment confirmed (concept prototype, no real payment).`}</p>
      <h2 class="h3 mt-24">Delivery</h2><p class="t2 mt-8">${o.delivery}</p>
      <h2 class="h3 mt-24">What happens next</h2>
      <ol class="next-steps mt-8"><li><span>01</span><span>Confirmation email with your order reference.</span></li><li><span>02</span><span>We crate the piece and check it against the condition report.</span></li><li><span>03</span><span>${o.collect ? "We call you to book a collection time." : "The courier calls to agree the delivery day."}</span></li></ol>
      <div class="btn-row mt-32"><a class="btn btn--primary" href="collection.html">Return to collection</a><a class="link" href="contact.html">Contact us</a></div></div>`;
  }

  // ---------- render ----------
  function render() {
    if (step === "success") return;
    if (!guard()) return;
    if (statusOf(co.id) === "sold") review.phase = "sold";
    location.hash !== "#" + step && history.replaceState(null, "", "#" + step);
    const body = step === "contact" ? contactHTML() : step === "delivery" ? deliveryHTML() : step === "payment" ? paymentHTML() : reviewHTML();
    main.innerHTML = stepperHTML() + body;
    side.innerHTML = summaryHTML();
    const m = money();
    bar.innerHTML = `<div><p class="caption t2">Total</p><p class="price">${m.totalText}</p></div><a class="link link--sm" href="#co-side">Order details</a>`;
    bar.hidden = false; document.body.classList.add("has-summary-bar");
    bind();
  }

  function go(s, focus = true) {
    step = s; review.phase = review.phase === "sold" ? "sold" : "idle";
    render();
    if (focus) { scrollTo({ top: 0 }); const h = $("h1", main); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
  }

  function radioGroup(sel, attr, onPick) {
    $$(sel, main).forEach(el => {
      el.addEventListener("click", () => onPick(el.dataset[attr]));
      el.addEventListener("keydown", (e) => {
        const all = $$(sel, main), i = all.indexOf(el);
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); onPick(el.dataset[attr]); }
        if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
          e.preventDefault(); const n = all[(i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + all.length) % all.length];
          onPick(n.dataset[attr]); setTimeout(() => $(`${sel}[data-${attr}="${n.dataset[attr]}"]`, main)?.focus(), 0);
        }
      });
    });
  }

  const luhn = (n) => { let s = 0, alt = false; for (let i = n.length - 1; i >= 0; i--) { let d = +n[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } s += d; alt = !alt; } return s % 10 === 0; };

  function bind() {
    const errsum = $("#errsum", main);
    if (step === "contact") {
      $("#f-contact").addEventListener("submit", (e) => {
        e.preventDefault();
        const ok = validate([
          [$("#c-email"), v => !v ? "Enter your email address." : !isEmail(v) ? "Enter an email like name@example.com." : null, "Email"],
          [$("#c-first"), v => v ? null : "Enter your first name.", "First name"],
          [$("#c-last"), v => v ? null : "Enter your last name.", "Last name"]
        ], errsum);
        if (!ok) return;
        co.contact = { email: $("#c-email").value.trim(), first: $("#c-first").value.trim(), last: $("#c-last").value.trim() };
        const p = byId(co.id);
        const returning = store.state.firstOrderUsed || /returning|repeat/i.test(co.contact.email);
        co.offer = !p.offer ? "none" : !returning ? "applied" : (store.state.subscribed && !store.state.subCodeUsed) ? "sub" : "not-eligible";
        co.max = Math.max(co.max, 1); saveCo(); go("delivery");
      });
    }
    if (step === "delivery") {
      const keep = () => {
        co.delivery = Object.assign(co.delivery, { street: $("#d-street").value, apt: $("#d-apt").value, postcode: $("#d-pc").value, city: $("#d-city").value, country: $("#d-country").value, phone: $("#d-phone").value, notes: $("#d-notes").value });
        saveCo();
      };
      $("#d-country").addEventListener("change", () => { keep(); if (COUNTRIES[co.delivery.country]) { store.state.delivery.country = co.delivery.country; store.save(); } const id = "d-country"; render(); $("#" + id).focus(); });
      radioGroup(".radio-card", "method", (v) => { keep(); co.delivery.method = v; saveCo(); render(); $(`[data-method="${v}"]`).focus(); });
      const wgc = $("#d-white"); wgc && wgc.addEventListener("change", () => { keep(); co.delivery.white = wgc.checked; store.state.delivery.white = wgc.checked; store.save(); saveCo(); render(); $("#d-white").focus(); });
      $("#f-delivery").addEventListener("submit", (e) => {
        e.preventDefault(); keep();
        const ctry = $("#d-country").value;
        const ok = validate([
          [$("#d-street"), v => v ? null : "Enter the street and number.", "Street and number"],
          [$("#d-pc"), v => !v ? "Enter the postcode." : COUNTRIES[ctry] && !COUNTRIES[ctry].pc.test(v.replace(/\s/g, "")) ? `Enter a ${COUNTRIES[ctry].pc.source.includes("4") ? 4 : 5}-digit postcode for ${ctry}, like ${COUNTRIES[ctry].ex}.` : null, "Postcode"],
          [$("#d-city"), v => v ? null : "Enter the city.", "City"],
          [$("#d-country"), v => COUNTRIES[v] ? null : "Online checkout covers Spain, France, Germany and Switzerland. For other countries, contact us for a quote, or choose collection.", "Country"],
          [$("#d-phone"), v => !v ? "Enter a phone number for the courier." : v.replace(/[^\d]/g, "").length < 8 ? "Enter a full phone number, like +34 600 000 000." : null, "Phone"]
        ].filter(([inp]) => co.delivery.method === "ship" || inp.id === "d-phone"), errsum);
        if (!ok) return;
        if (co.delivery.method === "collect" && !COUNTRIES[ctry]) co.delivery.country = ctry;
        co.max = Math.max(co.max, 2); saveCo(); go("payment");
      });
    }
    if (step === "payment") {
      const keep = () => {
        if ($("#p-num")) Object.assign(co.payment, { name: $("#p-name").value, num: $("#p-num").value, exp: $("#p-exp").value, cvc: "", billingSame: $("#p-bill").checked });
        saveCo();
      };
      radioGroup(".radio-card", "pay", (v) => { keep(); co.payment.method = v; saveCo(); render(); $(`[data-pay="${v}"]`).focus(); });
      const num = $("#p-num"), exp = $("#p-exp");
      num && num.addEventListener("input", () => { const d = num.value.replace(/\D/g, "").slice(0, 19); num.value = d.replace(/(.{4})/g, "$1 ").trim(); });
      exp && exp.addEventListener("input", (e) => { let d = exp.value.replace(/\D/g, "").slice(0, 4); if (d.length >= 3) d = d.slice(0, 2) + " / " + d.slice(2); exp.value = d; });
      $("#f-payment").addEventListener("submit", (e) => {
        e.preventDefault();
        if (co.payment.method === "card") {
          const ok = validate([
            [$("#p-name"), v => v ? null : "Enter the name as it appears on the card.", "Name on card"],
            [$("#p-num"), v => { const d = v.replace(/\D/g, ""); return !d ? "Enter the card number." : d.length < 13 || !luhn(d) ? "Check the card number. Demo: 4242 4242 4242 4242." : null; }, "Card number"],
            [$("#p-exp"), v => { const m = v.match(/^(\d{2}) \/ (\d{2})$/); if (!m) return "Enter the expiry as MM / YY."; const mm = +m[1], yy = 2000 + +m[2]; if (mm < 1 || mm > 12) return "Enter a month from 01 to 12."; const now = new Date(); if (yy < now.getFullYear() || (yy === now.getFullYear() && mm < now.getMonth() + 1)) return "This card has expired. Use another card."; return null; }, "Expiry"],
            [$("#p-cvc"), v => /^\d{3,4}$/.test(v) ? null : "Enter the 3 digits on the back of the card.", "Security code"]
          ], errsum);
          if (!ok) return;
          keep(); co.payment.last4 = $("#p-num").value.replace(/\D/g, "").slice(-4);
        }
        co.max = 3; saveCo(); go("review");
      });
    }
    if (step === "review") {
      const place = $("[data-place]", main);
      place && place.addEventListener("click", placeOrder);
      const chk = $("[data-check]", main);
      chk && chk.addEventListener("click", () => { review.phase = "checking"; render(); setTimeout(() => { review.phase = "checked"; render(); $("[data-place]", main)?.focus(); }, 1400); });
    }
  }

  main.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); go(g.dataset.go); } });

  function placeOrder() {
    if (store.checkExpiry() || !store.state.reservation) { main.innerHTML = expiredHTML(byId(co.id)); side.innerHTML = summaryHTML(); main.querySelector(".alert")?.focus?.(); return; }
    if (statusOf(co.id) === "sold") { review.phase = "sold"; render(); return; }
    review.phase = "processing"; render();
    $(".processing", main)?.scrollIntoView({ block: "center" });
    setTimeout(() => {
      if (store.checkExpiry() || !store.state.reservation) { main.innerHTML = expiredHTML(byId(co.id)); return; }
      if (statusOf(co.id) === "sold") { review.phase = "sold"; render(); return; }
      const outcome = store.state.sim.payment;
      if (outcome === "failed" || outcome === "network") { review.phase = outcome; render(); $(".alert", main)?.scrollIntoView({ block: "center" }); return; }
      finish();
    }, 1800);
  }

  function finish() {
    const m = money(), d = co.delivery, s = store.state;
    const p = m.p;
    const o = {
      ref: `R&F-ORD-${p.ref.split("-")[1]}-01`, first: co.contact.first, email: co.contact.email, method: co.payment.method, last4: co.payment.last4,
      collect: d.method === "collect",
      delivery: d.method === "collect" ? "Collection from the Valencia warehouse, by appointment. Free." : `Crate shipping${d.white ? " with white-glove" : ""} to ${esc(d.street)}${d.apt ? ", " + esc(d.apt) : ""}, ${esc(d.postcode)} ${esc(d.city)}, ${esc(d.country)}.<br>${m.q ? `Estimated ${m.q.days}. We call you the day before to agree a time.${m.q.customs ? " Swiss import VAT is charged on delivery." : ""}` : "We email a delivery quote for your address."}`
    };
    const sideHTML = summaryHTML(true);
    s.orders.push({ ref: o.ref, id: p.id, total: m.total, at: Date.now() });
    if (co.offer === "applied") s.firstOrderUsed = true;
    if (co.offer === "sub") s.subCodeUsed = true; // subscription stays active; the one-time 15% code is used
    if (!s.sim.sold.includes(p.id)) s.sim.sold.push(p.id);
    s.cart = s.cart.filter(x => x !== p.id); s.reservation = null;
    store.save();
    sessionStorage.removeItem(KEY);
    step = "success";
    history.replaceState(null, "", "#confirmed");
    main.innerHTML = successHTML(o); side.innerHTML = sideHTML;
    bar.hidden = true; document.body.classList.remove("has-summary-bar");
    scrollTo({ top: 0 }); $("#confirm").focus({ preventScroll: true });
  }

  render();
  document.addEventListener("rf:sim", () => { if (step !== "success") render(); });
  setInterval(() => { if (step === "success") return; const el = $("[data-left]"); if (el) el.textContent = fmtLeft(store.timeLeft()); if (store.checkExpiry() && step !== "review") render(); }, 30000);
  window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (STEPS.includes(h) && STEPS.indexOf(h) <= co.max && h !== step) go(h); });
})();
