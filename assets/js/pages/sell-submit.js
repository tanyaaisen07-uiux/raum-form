(function () {
  const { $, $$, esc, eur, icon, store, conditionBlock, alertBox, validate, setError, isEmail, CONDITION, toast } = window.RF;
  const root = $("#ss-root");
  const KEY = "rf_sell_draft_v1";
  const STEPS = ["details", "item", "photos", "price"];
  const NAMES = { details: "Your details", item: "Item", photos: "Photos", price: "Price and submit" };
  let d; try { d = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { d = null; }
  d = d || { details: { country: "Spain", type: "Private seller" }, item: { grade: 3 }, price: {}, max: 0 };
  let step = STEPS.includes(location.hash.slice(1)) && STEPS.indexOf(location.hash.slice(1)) <= d.max ? location.hash.slice(1) : STEPS[d.max];
  const photos = []; // {file, url, state}
  const saveD = () => sessionStorage.setItem(KEY, JSON.stringify(d));

  const f = (id, label, val = "", o = {}) => `<div class="field ${o.cls || ""}"><label for="${id}">${label}${o.req === false ? " (optional)" : " *"}</label>
    <input id="${id}" class="input" type="${o.type || "text"}" value="${esc(val ?? "")}" ${o.ac ? `autocomplete="${o.ac}"` : ""} ${o.im ? `inputmode="${o.im}"` : ""} ${o.help ? `aria-describedby="${id}-h"` : ""} ${o.dis ? "disabled" : ""}>
    ${o.help ? `<p class="helper" id="${id}-h">${o.help}</p>` : ""}</div>`;

  function stepper() {
    const cur = STEPS.indexOf(step);
    return `<nav aria-label="Submission steps"><ol class="stepper">${STEPS.map((s, i) => {
      const cls = i < cur ? "is-done" : i === cur ? "is-current" : "is-next";
      const inner = `<span class="n">0${i + 1} · ${i < cur ? "Done" : i === cur ? "Now" : "Next"}</span><span class="name">${NAMES[s]}</span>`;
      return `<li class="${cls}" ${i === cur ? 'aria-current="step"' : ""}>${i !== cur && i <= d.max ? `<button type="button" data-go="${s}">${inner}</button>` : inner}</li>`;
    }).join("")}</ol></nav>`;
  }

  const beforeStart = `<div class="side-note"><h2 class="h4">Before you start</h2><p class="body-sm t2 mt-12">About 10 minutes. You can go back to any step; nothing you enter is lost.</p><p class="body-sm t2 mt-8">Have measurements and 3 to 10 photos of your actual piece ready.</p><p class="body-sm t2 mt-8">Submission does not guarantee approval. Commission and payout terms: to be confirmed.</p></div>`;

  function detailsHTML() {
    const x = d.details;
    return `<form id="form" novalidate><div id="errsum" hidden></div><h2 class="h3">Your details</h2>
      <div class="form-grid mt-24">
        ${f("s-first", "First name", x.first, { ac: "given-name" })}${f("s-last", "Last name", x.last, { ac: "family-name" })}
        ${f("s-email", "Email", x.email, { type: "email", ac: "email", cls: "span-2", help: "We send review updates here." })}
        ${f("s-phone", "Phone", x.phone, { type: "tel", ac: "tel", req: false, cls: "span-2" })}
        <div class="field span-2"><label for="s-country">Country where the piece is *</label><select id="s-country" class="select" aria-describedby="s-country-h">${["Spain", "France", "Germany", "Switzerland", "Other country"].map(c => `<option ${x.country === c ? "selected" : ""}>${c}</option>`).join("")}</select><p class="helper" id="s-country-h">We accept sellers in Spain, France, Germany and Switzerland (concept scope).</p></div>
        <div class="field span-2"><span class="field-label" id="s-type-l">I am selling as *</span><div class="chips" role="radiogroup" aria-labelledby="s-type-l">${["Private seller", "Dealer or gallery"].map(t => `<button type="button" class="chip" role="radio" aria-checked="${x.type === t}" data-type="${t}">${t}</button>`).join("")}</div></div>
      </div>
      <div class="btn-row mt-32"><button class="btn btn--primary" type="submit">Continue to item</button><a class="link" href="sell.html">Back to Sell with us</a></div></form>`;
  }

  function itemHTML() {
    const x = d.item;
    return `<form id="form" novalidate><div id="errsum" hidden></div><h2 class="h3">Item details</h2>
      <div class="form-grid mt-24">
        ${f("i-name", "Item name", x.name, { cls: "span-2", help: "For example: Rosewood sideboard." })}
        ${f("i-designer", "Designer / manufacturer", x.designer, { cls: "span-2", help: "Write “Unknown” if you are not sure. We never guess an attribution." })}
        ${f("i-year", "Approximate year or period", x.year, { cls: "span-2", help: "For example: 1960s, or 1968." })}
        <div class="field span-2"><span class="field-label" id="i-cat-l">Category *</span><div class="chips" role="radiogroup" aria-labelledby="i-cat-l" id="i-cat" tabindex="-1">${["Seating", "Tables", "Storage", "Lighting"].map(t => `<button type="button" class="chip" role="radio" aria-checked="${x.category === t}" data-cat="${t}">${t}</button>`).join("")}</div></div>
      </div>
      <div class="form-grid form-grid--3 mt-24">${f("i-w", "Width, cm", x.w, { im: "numeric" })}${f("i-dd", "Depth, cm", x.dd, { im: "numeric" })}${f("i-h", "Height, cm", x.h, { im: "numeric" })}</div>
      <div class="form-grid mt-24">${f("i-mat", "Materials", x.mat, { cls: "span-2", help: "For example: rosewood veneer, steel legs." })}</div>
      <div class="field mt-24"><span class="field-label" id="i-grade-l">Condition grade *</span>
        <div class="chips grade-scale" role="radiogroup" aria-labelledby="i-grade-l">${[1, 2, 3, 4, 5].map(g => `<button type="button" class="chip" role="radio" aria-checked="${x.grade === g}" data-grade="${g}" aria-label="${g}: ${CONDITION[g].label}">${g}</button>`).join("")}</div></div>
      <div class="mt-24">${conditionBlock(x.grade, { compact: true })}<p class="caption t2 mt-8">Your grade is a starting point. Our team assigns the final grade after review.</p></div>
      <div class="form-grid mt-24">${f("i-prov", "Provenance or history", x.prov, { req: false, cls: "span-2", help: "Only what you know. Leave empty if unsure; we never invent provenance." })}</div>
      <div class="btn-row mt-32"><button class="btn btn--primary" type="submit">Continue to photos</button><button type="button" class="link" data-go="details">Back to your details</button></div></form>`;
  }

  function photosHTML() {
    return `<form id="form" novalidate><div id="errsum" hidden></div><h2 class="h3">Photos</h2>
      <p class="t2 mt-12">3 to 10 photos of your actual piece in daylight: the whole piece from the front, side and back, any maker's label, and every flaw.</p>
      <div class="upload mt-24" id="drop"><input type="file" id="ph-input" accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif" multiple aria-describedby="ph-help">
        ${icon("upload")}<p class="body-sm mt-8"><strong style="font-weight:500">Choose photos</strong> or drag them here</p><p class="caption t2 mt-4" id="ph-help">JPG, PNG or HEIC · up to 15 MB each · <span data-n>${photos.length}</span> of 10 added</p></div>
      <div id="ph-err" aria-live="polite"></div>
      <div class="thumbs" id="thumbs"></div>
      <div class="btn-row mt-32"><button class="btn btn--primary" type="submit">Continue to price</button><button type="button" class="link" data-go="item">Back to item</button></div></form>`;
  }

  function priceHTML() {
    const x = d.price;
    return `<form id="form" novalidate><div id="errsum" hidden></div><h2 class="h3">Price</h2>
      <div class="form-grid mt-24">
        ${f("p-ask", "Asking price", x.ask, { im: "numeric", help: "Your price. Our team may propose a listing price; nothing changes without your confirmation." })}
        ${f("p-cur", "Currency", "EUR", { dis: true, help: "EUR only for now." })}
        ${f("p-notes", "Additional notes", x.notes, { req: false, cls: "span-2" })}
      </div>
      <h2 class="h3 mt-40">Declaration</h2>
      <div class="mt-16 field"><label class="check"><input type="checkbox" id="p-c1" ${x.c1 ? "checked" : ""}><span>I confirm the information is accurate and the photos show my own piece. *</span></label></div>
      <div class="field"><label class="check"><input type="checkbox" id="p-c2" ${x.c2 ? "checked" : ""}><span>I understand submission does not guarantee approval, and that commission and payout terms will be shared before listing (to be confirmed). *</span></label></div>
      <div class="btn-row mt-32"><button class="btn btn--primary" type="submit">Submit application</button><button type="button" class="link" data-go="photos">Back to photos</button></div></form>`;
  }

  function previewHTML() {
    const i = d.item;
    const cover = photos.find(p => p.url && p.state === "ok");
    return `<div class="preview-card">${cover ? `<img src="${cover.url}" alt="Your cover photo">` : `<div class="ph" aria-hidden="true"></div>`}
      <p class="meta t2 mt-12">Draft · not yet submitted</p><p class="body mt-4" style="font-weight:500">${esc(i.name || "Your piece")}</p>
      <p class="body-sm t2 mt-4">${[i.category, i.year, i.grade ? `Condition ${i.grade} / 5 (your grade)` : "", `${photos.filter(p => p.state === "ok").length} photos`].filter(Boolean).map(esc).join(" · ")}</p>
      <p class="body-sm mt-8">Your asking price: <span data-ask>${d.price.ask ? eur(+d.price.ask.replace(/\D/g, "")) : "—"}</span></p></div>`;
  }

  function receivedHTML(sub) {
    return `<div class="two-col" style="padding-top:24px"><div>
      <div class="confirm-panel" tabindex="-1" id="confirm"><p class="overline t2" style="font-size:12px">Submission received</p>
        <h2 class="h2 mt-8">Thank you, ${esc(sub.first)}. We have your piece.</h2>
        <p class="body-sm mt-12" style="font-weight:500">Reference ${esc(sub.ref)}</p>
        <p class="t2 mt-8">We'll email ${esc(sub.email)} when the review starts (concept prototype, no email is sent).</p></div>
      <h3 class="h3 mt-40">Where it is now</h3>
      <ol class="timeline mt-16">${["Submitted", "Under review", "Decision", "Price and listing", "Sale and payout"].map((t, i) => `<li class="${i === 0 ? "is-done" : i === 1 ? "is-current" : ""}">${t}${i === 1 ? "<small>Review time: to be confirmed</small>" : ""}</li>`).join("")}</ol>
      <h3 class="h3 mt-40">What happens next</h3>
      <ol class="next-steps mt-8"><li><span>01</span><span>Our team reviews the piece, photos and any provenance.</span></li><li><span>02</span><span>We may ask for more information or photos.</span></li><li><span>03</span><span>If approved, we propose a price. Nothing is published without your confirmation.</span></li></ol>
      <div class="btn-row mt-32"><a class="btn btn--primary" href="seller.html">View your pieces</a><a class="link" href="sell-submit.html">Submit another item</a></div></div>
      <aside class="two-col__side">${previewHTML().replace("Draft · not yet submitted", "Under review")}</aside></div>`;
  }

  function render(focus) {
    history.replaceState(null, "", "#" + step);
    const body = step === "details" ? detailsHTML() : step === "item" ? itemHTML() : step === "photos" ? photosHTML() : priceHTML();
    root.innerHTML = stepper() + `<div class="two-col" style="padding-top:0"><div>${body}</div><aside class="two-col__side">${step === "price" ? previewHTML() : beforeStart}</aside></div>`;
    bind();
    if (step === "photos") paintThumbs();
    if (focus) { scrollTo({ top: 0 }); const h = $("h2", root); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }
  const go = (s) => { step = s; render(true); };
  root.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"); if (g) { collect(); go(g.dataset.go); } });

  function collect() {
    if (step === "details" && $("#s-first")) Object.assign(d.details, { first: $("#s-first").value.trim(), last: $("#s-last").value.trim(), email: $("#s-email").value.trim(), phone: $("#s-phone").value.trim(), country: $("#s-country").value });
    if (step === "item" && $("#i-name")) Object.assign(d.item, { name: $("#i-name").value.trim(), designer: $("#i-designer").value.trim(), year: $("#i-year").value.trim(), w: $("#i-w").value.trim(), dd: $("#i-dd").value.trim(), h: $("#i-h").value.trim(), mat: $("#i-mat").value.trim(), prov: $("#i-prov").value.trim() });
    if (step === "price" && $("#p-ask")) Object.assign(d.price, { ask: $("#p-ask").value.trim(), notes: $("#p-notes").value.trim(), c1: $("#p-c1").checked, c2: $("#p-c2").checked });
    saveD();
  }

  function chipGroup(attr, onPick) {
    $$(`[data-${attr}]`, root).forEach(b => {
      b.addEventListener("click", () => onPick(b.dataset[attr]));
      b.addEventListener("keydown", (e) => {
        if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
        e.preventDefault(); const all = $$(`[data-${attr}]`, root), i = all.indexOf(b);
        const n = all[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length];
        onPick(n.dataset[attr]); $(`[data-${attr}="${n.dataset[attr]}"]`, root)?.focus();
      });
    });
  }
  const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return isNaN(n) || n <= 0 || n > 1000 ? "Enter a size in centimetres, like 75." : null; };

  function bind() {
    const form = $("#form"), errsum = $("#errsum");
    if (step === "details") {
      chipGroup("type", (v) => { collect(); d.details.type = v; saveD(); $$("[data-type]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.type === v))); });
      form.addEventListener("submit", (e) => {
        e.preventDefault(); collect();
        if (!validate([
          [$("#s-first"), v => v ? null : "Enter your first name.", "First name"],
          [$("#s-last"), v => v ? null : "Enter your last name.", "Last name"],
          [$("#s-email"), v => !v ? "Enter your email address." : !isEmail(v) ? "Enter an email like name@example.com." : null, "Email"],
          [$("#s-country"), v => v === "Other country" ? "We currently accept sellers in Spain, France, Germany and Switzerland." : null, "Country"]
        ], errsum)) return;
        d.max = Math.max(d.max, 1); saveD(); go("item");
      });
    }
    if (step === "item") {
      chipGroup("cat", (v) => { collect(); d.item.category = v; saveD(); $$("[data-cat]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.cat === v))); setError($("#i-cat"), null); });
      chipGroup("grade", (v) => { collect(); d.item.grade = +v; saveD(); render(); $(`[data-grade="${v}"]`).focus(); });
      form.addEventListener("submit", (e) => {
        e.preventDefault(); collect();
        const cat = $("#i-cat"); cat.id = "i-cat";
        const ok = validate([
          [$("#i-name"), v => v ? null : "Enter a short name for the piece.", "Item name"],
          [$("#i-designer"), v => v ? null : "Enter the designer or manufacturer, or write “Unknown”.", "Designer / manufacturer"],
          [$("#i-year"), v => v ? null : "Enter a year or period, like 1960s.", "Year or period"],
          [Object.assign(cat, { value: d.item.category || "" }), v => v ? null : "Choose a category.", "Category"],
          [$("#i-w"), num, "Width"], [$("#i-dd"), num, "Depth"], [$("#i-h"), num, "Height"],
          [$("#i-mat"), v => v ? null : "Enter the main materials.", "Materials"]
        ], errsum);
        if (!ok) return;
        d.max = Math.max(d.max, 2); saveD(); go("photos");
      });
    }
    if (step === "photos") {
      const input = $("#ph-input"), drop = $("#drop");
      input.addEventListener("change", () => { addFiles([...input.files]); input.value = ""; });
      ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-drag"); }));
      ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("is-drag"); }));
      drop.addEventListener("drop", (e) => addFiles([...e.dataTransfer.files]));
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const ok = photos.filter(p => p.state === "ok").length;
        if (ok < 3) {
          drop.setAttribute("aria-invalid", "true");
          $("#ph-err").innerHTML = `<p class="error-msg mt-8">${icon("error")}<span>Add at least 3 photos of your piece (${ok} added). Front, side and any label help most.</span></p>`;
          input.focus(); return;
        }
        d.max = Math.max(d.max, 3); d.photoCount = ok; saveD(); go("price");
      });
    }
    if (step === "price") {
      $("#p-ask").addEventListener("input", (e) => { const n = e.target.value.replace(/\D/g, ""); e.target.value = n ? (+n).toLocaleString("en-US") : ""; $("[data-ask]").textContent = n ? eur(+n) : "—"; });
      form.addEventListener("submit", (e) => {
        e.preventDefault(); collect();
        if (!validate([
          [$("#p-ask"), v => { const n = +v.replace(/\D/g, ""); return !n ? "Enter your asking price in euros." : n < 100 ? "Enter at least €100. We list pieces from €100." : null; }, "Asking price"],
          [$("#p-c1"), v => v ? null : "Confirm the information is accurate.", "Declaration"],
          [$("#p-c2"), v => v ? null : "Confirm you understand the terms.", "Terms"]
        ], errsum)) return;
        const btn = $("button[type=submit]", form); btn.classList.add("is-loading"); btn.disabled = true;
        thumbData().then((thumb) => setTimeout(() => submit(thumb), 900));
      });
    }
  }

  function addFiles(files) {
    const err = [];
    files.forEach(file => {
      if (photos.length >= 10) { err.push("You can add up to 10 photos."); return; }
      const okType = /image\/(jpeg|png|heic|heif)/.test(file.type) || /\.(jpe?g|png|heic|heif)$/i.test(file.name);
      if (!okType) { photos.push({ name: file.name, state: "invalid", msg: "Not a JPG, PNG or HEIC file" }); return; }
      if (file.size > 15 * 1024 * 1024) { photos.push({ name: file.name, state: "invalid", msg: "Larger than 15 MB" }); return; }
      const ph = { name: file.name, file, url: /heic|heif/i.test(file.type + file.name) ? null : URL.createObjectURL(file), state: "uploading" };
      photos.push(ph);
      setTimeout(() => { ph.state = "ok"; paintThumbs(); }, 500 + Math.random() * 700);
    });
    $("#ph-err").innerHTML = err.length ? `<p class="error-msg mt-8">${icon("error")}<span>${err[0]}</span></p>` : "";
    $("#drop").removeAttribute("aria-invalid");
    paintThumbs();
  }
  function paintThumbs() {
    const host = $("#thumbs"); if (!host) return;
    host.innerHTML = photos.map((p, i) => `<div class="thumb ${p.state === "uploading" ? "is-uploading" : ""}" ${p.state === "invalid" ? 'style="border-color:var(--error)"' : ""}>
      ${p.url ? `<img src="${p.url}" alt="${esc(p.name)}">` : `<div style="display:grid;place-items:center;height:100%;padding:8px;text-align:center" class="caption t2">${p.state === "invalid" ? `<span class="accent">${esc(p.msg)}</span>` : esc(p.name)}</div>`}
      ${i === photos.findIndex(x => x.state === "ok") ? `<span class="tag">Cover</span>` : p.state === "uploading" ? `<span class="tag">Uploading…</span>` : p.state === "invalid" ? `<span class="tag accent">Not added</span>` : ""}
      <button type="button" data-rm="${i}" aria-label="Remove ${esc(p.name)}">${icon("close", "icon icon--sm")}</button></div>`).join("");
    const n = $("[data-n]"); if (n) n.textContent = photos.filter(p => p.state === "ok").length;
    $$("[data-rm]", host).forEach(b => b.addEventListener("click", () => { const p = photos[+b.dataset.rm]; p.url && URL.revokeObjectURL(p.url); photos.splice(+b.dataset.rm, 1); paintThumbs(); $("#ph-input")?.focus(); }));
  }
  function thumbData() {
    const ph = photos.find(p => p.state === "ok" && p.url);
    if (!ph) return Promise.resolve(null);
    return new Promise((res) => {
      const img = new Image(); img.onload = () => { try { const c = document.createElement("canvas"); c.width = 96; c.height = 96; const s = Math.min(img.width, img.height); c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96); res(c.toDataURL("image/jpeg", .7)); } catch (e) { res(null); } };
      img.onerror = () => res(null); img.src = ph.url;
    });
  }

  function submit(thumb) {
    const subs = store.state.seller.submissions;
    const ref = `R&F-APP-0${222 + subs.length}`;
    const sub = { ref, first: d.details.first, email: d.details.email, title: d.item.name, category: d.item.category, period: d.item.year, grade: d.item.grade, photos: d.photoCount || photos.filter(p => p.state === "ok").length, asking: +String(d.price.ask).replace(/\D/g, ""), img: thumb, status: "under-review", meta: "submitted today" };
    subs.unshift(sub); store.save();
    sessionStorage.removeItem(KEY);
    history.replaceState(null, "", "#received");
    root.innerHTML = receivedHTML(sub);
    $("#ss-h1").textContent = "Submission received";
    scrollTo({ top: 0 }); $("#confirm").focus({ preventScroll: true });
  }

  render();
})();
