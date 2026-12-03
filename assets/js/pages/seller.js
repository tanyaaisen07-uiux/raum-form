(function () {
  const { $, $$, esc, eur, icon, store, overlay, alertBox, toast, validate, CONDITION } = window.RF;
  const { sellerDemo, SELLER_STATUS } = window.RF_DATA;
  const root = $("#seller-root");
  const ST = store.state.seller;

  const APP_FLOW = ["Submitted", "Under review", "Decision", "Price and listing", "Sale and payout"];
  const SALE_FLOW = ["Sold", "Collected", "Inspected", "Payout pending", "Paid out"];
  const ACTION = { "under-review": "View application", "info-required": "Provide information", "approved": "Review listing", "declined": "See reason", "published": "View listing", "reserved": "No action needed", "payout-pending": "Track payout", "paid-out": "View payout" };

  function rows() {
    return [...ST.submissions, ...sellerDemo].map(r => Object.assign({}, r, ST.overrides[r.ref] || {}));
  }
  function patch(ref, obj) { ST.overrides[ref] = Object.assign(ST.overrides[ref] || {}, obj); store.save(); render(); }

  function badge(s) { const m = SELLER_STATUS[s]; return `<span class="badge ${m.badge}">${m.label}</span>`; }
  function priceCell(r) {
    if (r.status === "declined") return "Not listed";
    if (r.status === "payout-pending" || r.status === "paid-out") return "Sold at listed price";
    if (r.listed) return eur(r.listed);
    return `${eur(r.asking)} asking`;
  }

  function render() {
    const list = rows();
    const count = (arr) => list.filter(r => arr.includes(r.status)).length;
    root.innerHTML = `<div class="stats">
        <div><strong>${count(["under-review", "info-required"])}</strong><span class="caption t2">Under review</span></div>
        <div><strong>${count(["approved"])}</strong><span class="caption t2">Approved</span></div>
        <div><strong>${count(["published"])}</strong><span class="caption t2">Published</span></div>
        <div><strong>${count(["reserved"])}</strong><span class="caption t2">Reserved</span></div>
        <div><strong>${count(["sold", "payout-pending", "paid-out"])}</strong><span class="caption t2">Sold</span></div>
      </div>
      <p class="caption t2 mt-16">Each piece is at one stage of its lifecycle: Under review → Approved → Published → Reserved → Sold → Payout pending → Paid out. Counts are per stage.</p>
      <div class="rows mt-40">${list.map(r => `<div class="row">
        ${r.img ? `<img src="${r.img}" alt="">` : `<span class="ph" aria-hidden="true"></span>`}
        <div><p class="body-sm" style="font-weight:500">${esc(r.title)}</p><p class="meta t2">${esc(r.ref)} · ${esc(r.meta)}</p></div>
        <div>${badge(r.status)}</div>
        <div class="body-sm">${priceCell(r)}</div>
        <div class="row__action">${r.status === "reserved" ? `<button class="link" data-view="${esc(r.ref)}" aria-label="Details for ${esc(r.title)}">No action needed</button>` : `<button class="link" data-view="${esc(r.ref)}" aria-label="${ACTION[r.status]}: ${esc(r.title)}">${ACTION[r.status]}</button>`}</div>
      </div>`).join("")}</div>
      <div class="btn-row mt-32"><a class="btn btn--secondary" href="sell-submit.html">Submit an item</a></div>`;
  }

  function timeline(steps, current, notes = {}) {
    return `<ol class="timeline">${steps.map((t, i) => `<li class="${i < current ? "is-done" : i === current ? "is-current" : ""}">${t}${notes[i] ? `<small>${notes[i]}</small>` : ""}</li>`).join("")}</ol>`;
  }

  function payout(r, paid) {
    return `<dl class="payout mt-24">
      <dt>Sale price</dt><dd>${eur(r.listed)}</dd>
      <dt>Commission</dt><dd>To be confirmed</dd>
      <dt>Collection fee</dt><dd>To be confirmed</dd>
      <dt class="total">Your payout</dt><dd class="total">${paid ? "Paid out · amount per your agreement" : "Sale price minus commission (to be confirmed)"}</dd></dl>
      <p class="caption t2 mt-12">Payout happens only after collection, inspection and acceptance, and sale confirmation. Payout timing and method: to be confirmed.</p>`;
  }

  function detail(ref, opener) {
    const r = rows().find(x => x.ref === ref);
    let body = "", actions = "", proto = "";
    const appHead = `<p class="caption t2">${esc(r.ref)}${r.category ? ` · ${esc(r.category)}` : ""}${r.period ? ` · ${esc(r.period)}` : ""}${r.grade ? ` · Condition ${r.grade} / 5 (your grade)` : ""}${r.photos ? ` · ${r.photos} photos` : ""}</p>`;
    switch (r.status) {
      case "under-review":
        body = `${appHead}<div class="mt-24">${timeline(APP_FLOW, 1, { 1: r.resubmitted ? "Resubmitted with new information" : "Review time: to be confirmed" })}</div>
          <p class="t2 mt-24">We're checking the piece, its condition and any provenance. We'll email you if we need anything. Nothing is published without your confirmation.</p>`;
        proto = `<button class="opt" data-sim="info-required">Team asks for more information</button><button class="opt" data-sim="approved">Team approves the piece</button><button class="opt" data-sim="declined">Team declines the piece</button>`;
        break;
      case "info-required":
        body = `${appHead}<div class="mt-24">${timeline(APP_FLOW, 1, { 1: "Waiting for you" })}</div>
          <div class="mt-24">${alertBox({ type: "warning", title: "Information required", body: "Please add a clear photo of any maker's label or stamp, and a photo of the back of the piece. If there is no label, tell us so." })}</div>
          <form id="info-form" class="mt-24" novalidate><div class="field"><label for="info-msg">Your reply *</label><textarea id="info-msg" class="textarea" placeholder="For example: there is a stamp inside the left door, photo attached."></textarea></div>
          <div class="field mt-16"><label for="info-files">Photos (optional)</label><input id="info-files" type="file" multiple accept="image/jpeg,image/png,.heic" class="input" style="padding:10px;height:auto"></div>
          <div class="btn-row mt-24"><button class="btn btn--primary" type="submit">Send information</button><button type="button" class="link" data-close>Later</button></div></form>`;
        break;
      case "approved": {
        const prop = r.proposed || Math.round(r.asking * 1.05 / 50) * 50;
        body = `${appHead}<div class="mt-24">${timeline(APP_FLOW, 3, { 3: "Waiting for your confirmation" })}</div>
          <div class="mt-24">${alertBox({ type: "success", title: "Approved for the collection", body: "We've prepared the listing. Check the proposed price and the preview. Nothing is published until you confirm." })}</div>
          <div class="grid-12 mt-24" style="align-items:start"><div style="grid-column:span 6">${r.img ? `<img src="${r.img}" alt="" style="width:100%;aspect-ratio:4/3;object-fit:cover">` : ""}</div>
          <dl style="grid-column:span 6" class="payout"><dt>Your asking price</dt><dd>${eur(r.asking)}</dd><dt>Proposed listing price</dt><dd style="font-weight:500">${eur(prop)}</dd><dt>Final condition grade</dt><dd>${r.grade || 3} / 5 · ${CONDITION[r.grade || 3].label}</dd><dt>Commission</dt><dd>To be confirmed</dd></dl></div>
          <p class="caption t2 mt-16">The proposed price is a suggestion based on condition and recent demand. You can accept it or ask for a change.</p>`;
        actions = `<div class="btn-row mt-24"><button class="btn btn--primary" data-do="publish" data-price="${prop}">Confirm price and publish</button><button class="link" data-do="changes">Request a change</button></div>`;
        break;
      }
      case "declined":
        body = `${appHead}<div class="mt-24">${timeline(APP_FLOW, 2, { 2: "Declined" })}</div>
          <div class="mt-24">${alertBox({ type: "info", title: "Not accepted this time", body: "This piece is outside the period we collect (1950 to 1990). We list original pieces from that period only. Thank you for thinking of us." })}</div>
          <p class="caption t2 mt-16">Questions about the decision? <a href="contact.html">Contact us</a>; the review process for appeals is to be confirmed.</p>`;
        break;
      case "published":
        body = `<p class="caption t2">${esc(r.ref)} · listed</p><div class="mt-24">${timeline(["Approved", "Published", "Reserved", "Sold", "Paid out"], 1)}</div>
          <p class="t2 mt-24">Your piece is live at ${eur(r.listed)}. When a buyer reserves it, it's held for them for up to 48 hours.</p>`;
        actions = r.productId ? `<div class="btn-row mt-24"><a class="btn btn--primary" href="product.html?id=${r.productId}">View listing</a></div>` : "";
        proto = `<button class="opt" data-sim="reserved">A buyer reserves the piece</button>`;
        break;
      case "reserved":
        body = `<p class="caption t2">${esc(r.ref)} · listed</p><div class="mt-24">${timeline(["Approved", "Published", "Reserved", "Sold", "Paid out"], 2, { 2: "Held for up to 48 h" })}</div>
          <p class="t2 mt-24">A buyer has reserved your piece. No action needed. If they buy it, we arrange collection and inspection; if not, it returns to the collection automatically.</p>`;
        proto = `<button class="opt" data-sim="payout-pending">The buyer completes the purchase</button><button class="opt" data-sim="published">The reservation expires</button>`;
        break;
      case "payout-pending":
        body = `<p class="caption t2">${esc(r.ref)} · sold</p><div class="mt-24">${timeline(SALE_FLOW, 3, { 3: "Timing: to be confirmed" })}</div>${payout(r, false)}`;
        proto = `<button class="opt" data-sim="paid-out">Payout is sent</button>`;
        break;
      case "paid-out":
        body = `<p class="caption t2">${esc(r.ref)} · sold</p><div class="mt-24">${timeline(SALE_FLOW, 4)}</div>
          <div class="mt-24">${alertBox({ type: "success", title: "Paid out", body: "The payout for this sale has been sent (concept prototype, no real transfer)." })}</div>${payout(r, true)}`;
        break;
    }
    const { el, close } = overlay(`<div class="scrim scrim--center"><div class="dialog dialog--wide" aria-labelledby="sd-title">
      <div class="dialog__head"><div><h2 class="h3" id="sd-title">${esc(r.title)}</h2><div class="mt-8">${badge(r.status)}</div></div><button class="icon-btn" data-close aria-label="Close">${icon("close")}</button></div>
      <div class="dialog__body">${body}${actions}
        ${proto ? `<div class="proto" style="position:static;width:auto;max-height:none;box-shadow:none;margin-top:32px;border-color:var(--border)"><h2 style="font-size:13px">Prototype: next step</h2><p class="caption t2 mt-4">Simulates what the team or a buyer does next.</p>${proto}</div>` : ""}
      </div></div></div>`, { label: r.title, returnFocus: opener });

    el.addEventListener("click", (e) => {
      const s = e.target.closest("[data-sim]");
      if (s) { patch(ref, { status: s.dataset.sim }); close(); setTimeout(() => detail(ref), 0); toast(`Status: ${SELLER_STATUS[s.dataset.sim].label}`); }
      const a = e.target.closest("[data-do]");
      if (a && a.dataset.do === "publish") { patch(ref, { status: "published", listed: +a.dataset.price, meta: "listed today" }); close(); toast("Published. Your piece is now in the collection (demo)."); }
      if (a && a.dataset.do === "changes") {
        a.closest(".btn-row").outerHTML = `<form id="chg" class="mt-24" novalidate><div class="field"><label for="chg-msg">What would you like to change? *</label><textarea id="chg-msg" class="textarea"></textarea></div><div class="btn-row mt-16"><button class="btn btn--primary" type="submit">Send request</button><button class="link" type="button" data-close>Cancel</button></div></form>`;
        $("#chg-msg", el).focus();
        $("#chg", el).addEventListener("submit", (ev) => { ev.preventDefault(); if (!validate([[$("#chg-msg", el), v => v ? null : "Tell us what to change.", "Change request"]])) return; patch(ref, { status: "under-review", resubmitted: true }); close(); toast("Request sent. The listing is back with our team."); });
      }
    });
    const inf = $("#info-form", el);
    inf && inf.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate([[$("#info-msg", el), v => v ? null : "Write a short reply, even if there is no label.", "Your reply"]])) return;
      patch(ref, { status: "under-review", resubmitted: true }); close(); toast("Thank you. Your application is back under review.");
    });
  }

  root.addEventListener("click", (e) => { const v = e.target.closest("[data-view]"); if (v) detail(v.dataset.view, v); });
  render();
})();
