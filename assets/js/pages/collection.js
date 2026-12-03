(function () {
  const { $, $$, esc, eur, icon, products, designers, card, overlay, statusOf, qs } = window.RF;
  const TYPES = ["Seating", "Tables", "Storage", "Lighting"];
  const DECADES = [1950, 1960, 1970, 1980];
  const MATERIALS = [...new Set(products.flatMap(p => p.materials))].sort();
  const SORTS = [
    ["newest", "Newest first", "Newest"],
    ["price-asc", "Price: low to high", "Price ↑"],
    ["price-desc", "Price: high to low", "Price ↓"],
    ["year-asc", "Year: oldest first", "Oldest"]
  ];

  const blank = () => ({ type: [], decade: [], designer: "", material: "", min: "", max: "", avail: false, offer: false, q: "", sort: "newest" });
  const p = new URLSearchParams(location.search);
  let f = blank();
  if (p.get("type")) f.type = p.get("type").split(",").filter(t => TYPES.includes(t));
  if (p.get("decade")) f.decade = p.get("decade").split(",").map(Number).filter(Boolean);
  f.designer = p.get("designer") || "";
  f.material = p.get("material") || "";
  f.min = p.get("min") || ""; f.max = p.get("max") || "";
  f.avail = p.get("available") === "1";
  f.offer = p.get("offer") === "1";
  f.q = (p.get("q") || "").trim();
  f.sort = SORTS.some(s => s[0] === p.get("sort")) ? p.get("sort") : "newest";

  const decadeOf = (y) => Math.floor(y / 10) * 10;
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  function match(pr, F, skip) {
    if (skip !== "type" && F.type.length && !F.type.includes(pr.type)) return false;
    if (skip !== "decade" && F.decade.length && !F.decade.includes(decadeOf(pr.year))) return false;
    if (skip !== "designer" && F.designer && pr.designer !== F.designer) return false;
    if (skip !== "material" && F.material && !pr.materials.includes(F.material)) return false;
    const min = parseFloat(F.min), max = parseFloat(F.max);
    if (skip !== "price" && (!isNaN(min) || !isNaN(max))) {
      if (pr.price == null) return false;
      if (!isNaN(min) && pr.price < min) return false;
      if (!isNaN(max) && pr.price > max) return false;
    }
    const st = statusOf(pr.id);
    if (skip !== "avail" && F.avail && !(st === "available" || st === "reserved-you" || st === "request")) return false;
    if (skip !== "offer" && F.offer && !(pr.offer && (st === "available" || st === "reserved-you"))) return false;
    if (F.q) {
      const hay = norm([pr.title, pr.designer, pr.ref, pr.country, pr.type, pr.materialText, pr.manufacturer, pr.year].join(" "));
      if (!norm(F.q).split(/\s+/).every(w => hay.includes(w))) return false;
    }
    return true;
  }
  function results(F) {
    const list = products.filter(pr => match(pr, F));
    const s = F.sort;
    const price = (x) => x.price == null ? Infinity : x.price;
    list.sort((a, b) => s === "price-asc" ? price(a) - price(b) : s === "price-desc" ? (b.price ?? -1) - (a.price ?? -1) : s === "year-asc" ? a.year - b.year : b.added - a.added);
    return list;
  }

  function filtersHTML(F, px) {
    const cnt = (fn, skip) => products.filter(pr => fn(pr) && match(pr, F, skip)).length;
    const availN = products.filter(pr => { const st = statusOf(pr.id); return (st === "available" || st === "reserved-you" || st === "request") && match(pr, F, "avail"); }).length;
    const offerN = products.filter(pr => { const st = statusOf(pr.id); return pr.offer && (st === "available" || st === "reserved-you") && match(pr, F, "offer"); }).length;
    return `
      <fieldset><legend>Type</legend>
        ${TYPES.map(t => { const n = cnt(pr => pr.type === t, "type"); return `<label class="check"><input type="checkbox" id="${px}type-${t}" name="type" value="${t}" ${F.type.includes(t) ? "checked" : ""} ${!n && !F.type.includes(t) ? "disabled" : ""}><span>${t}</span><span class="check__count">${n}</span></label>`; }).join("")}
      </fieldset>
      <fieldset><legend>Decade</legend><div class="chips">
        ${DECADES.map(d => { const n = cnt(pr => decadeOf(pr.year) === d, "decade"); return `<button type="button" class="chip" id="${px}dec-${d}" data-decade="${d}" aria-pressed="${F.decade.includes(d)}" ${!n && !F.decade.includes(d) ? "disabled" : ""} aria-label="${d}s, ${n} pieces">${d}s</button>`; }).join("")}
      </div></fieldset>
      <fieldset><div class="field"><label for="${px}designer">Designer</label>
        <select id="${px}designer" name="designer" class="select"><option value="">All designers</option>${designers.map(d => `<option ${F.designer === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></div></fieldset>
      <fieldset><div class="field"><label for="${px}material">Material</label>
        <select id="${px}material" name="material" class="select"><option value="">All materials</option>${MATERIALS.map(m => `<option ${F.material === m ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></div></fieldset>
      <fieldset><legend>Price, €</legend>
        <div class="price-range"><label class="sr-only" for="${px}min">Minimum price</label><input id="${px}min" name="min" class="input" inputmode="numeric" placeholder="Min" value="${esc(F.min)}">
        <span class="t2" aria-hidden="true">to</span><label class="sr-only" for="${px}max">Maximum price</label><input id="${px}max" name="max" class="input" inputmode="numeric" placeholder="Max" value="${esc(F.max)}"></div>
        <p class="helper mt-8">Pieces with price on request are hidden when a price range is set.</p>
      </fieldset>
      <fieldset><legend>Availability</legend>
        <label class="check"><input type="checkbox" id="${px}avail" name="avail" ${F.avail ? "checked" : ""}><span>Available now</span><span class="check__count">${availN}</span></label>
        <label class="check"><input type="checkbox" id="${px}offer" name="offer" ${F.offer ? "checked" : ""}><span>First-order offer</span><span class="check__count">${offerN}</span></label>
      </fieldset>`;
  }

  function readForm(form, F) {
    const N = { ...F };
    N.type = $$('input[name="type"]:checked', form).map(i => i.value);
    N.decade = $$("[data-decade]", form).filter(b => b.getAttribute("aria-pressed") === "true").map(b => +b.dataset.decade);
    N.designer = form.designer.value; N.material = form.material.value;
    N.min = form.min.value.replace(/[^\d]/g, ""); N.max = form.max.value.replace(/[^\d]/g, "");
    N.avail = form.avail.checked; N.offer = form.offer.checked;
    return N;
  }

  function bindForm(form, getF, setF, live) {
    form.addEventListener("change", () => setF(readForm(form, getF())));
    form.addEventListener("click", (e) => {
      const b = e.target.closest("[data-decade]"); if (!b) return;
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
      setF(readForm(form, getF()));
    });
    let t; form.addEventListener("input", (e) => { if (e.target.name === "min" || e.target.name === "max") { clearTimeout(t); t = setTimeout(() => setF(readForm(form, getF())), 450); } });
    form.addEventListener("submit", (e) => e.preventDefault());
  }

  function syncURL() {
    const u = new URLSearchParams();
    if (f.type.length) u.set("type", f.type.join(","));
    if (f.decade.length) u.set("decade", f.decade.join(","));
    if (f.designer) u.set("designer", f.designer);
    if (f.material) u.set("material", f.material);
    if (f.min) u.set("min", f.min); if (f.max) u.set("max", f.max);
    if (f.avail) u.set("available", "1"); if (f.offer) u.set("offer", "1");
    if (f.q) u.set("q", f.q);
    if (f.sort !== "newest") u.set("sort", f.sort);
    history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
  }

  function activeChips() {
    const c = [];
    if (f.q) c.push(["q", `Search: “${f.q}”`]);
    f.type.forEach(t => c.push(["type:" + t, t]));
    f.decade.forEach(d => c.push(["decade:" + d, d + "s"]));
    if (f.designer) c.push(["designer", f.designer]);
    if (f.material) c.push(["material", f.material]);
    if (f.min || f.max) c.push(["price", `${f.min ? eur(f.min) : "€0"} to ${f.max ? eur(f.max) : "any"}`]);
    if (f.avail) c.push(["avail", "Available now"]);
    if (f.offer) c.push(["offer", "First-order offer"]);
    return c;
  }
  function removeChip(k) {
    const [a, b] = k.split(":");
    if (a === "q") f.q = "";
    if (a === "type") f.type = f.type.filter(x => x !== b);
    if (a === "decade") f.decade = f.decade.filter(x => x !== +b);
    if (a === "designer") f.designer = "";
    if (a === "material") f.material = "";
    if (a === "price") { f.min = ""; f.max = ""; }
    if (a === "avail") f.avail = false;
    if (a === "offer") f.offer = false;
  }

  const desk = $("#filters-desktop");
  function render({ keepForm = false } = {}) {
    const list = results(f);
    const chips = activeChips();
    $("#col-count").textContent = `${products.length} pieces`;
    $("#showing").textContent = chips.length ? `Showing ${list.length} of ${products.length} pieces` : "Showing all pieces";
    $("#filters-n").textContent = chips.length ? `(${chips.length})` : "";
    $("#sort-short").textContent = SORTS.find(s => s[0] === f.sort)[2];
    $("#sort").value = f.sort;
    if (!keepForm) desk.innerHTML = filtersHTML(f, "d-");
    else { // refresh counts without losing focus
      const active = document.activeElement && document.activeElement.id;
      desk.innerHTML = filtersHTML(f, "d-");
      if (active && document.getElementById(active)) { const el = document.getElementById(active); el.focus(); if (el.setSelectionRange && el.value) el.setSelectionRange(el.value.length, el.value.length); }
    }
    $("#active-filters").innerHTML = chips.length ? chips.map(([k, l]) => `<button type="button" class="chip chip--active" data-remove="${esc(k)}" aria-label="Remove filter ${esc(l)}">${esc(l)} ${icon("close")}</button>`).join("") + `<button type="button" class="link link--sm" data-clear>Clear all</button>` : "";
    const grid = $("#grid"), empty = $("#empty");
    if (list.length) {
      grid.hidden = false; empty.hidden = true;
      grid.innerHTML = list.map(pr => card(pr)).join("");
    } else {
      grid.hidden = true; empty.hidden = false;
      empty.innerHTML = `<div class="empty"><h2 class="h3">${f.q ? `Nothing found for “${esc(f.q)}”` : "No pieces match these filters"}</h2>
        <p class="t2 mt-12">${f.q ? "Check the spelling, or search by designer, piece name, material or lot number (for example R&amp;F-0142)." : "Remove a filter or two to see more pieces. New pieces arrive every week."}</p>
        <div class="btn-row mt-24"><button class="btn btn--primary" type="button" data-clear>Show all pieces</button><a class="link" href="contact.html">Ask us to find a piece</a></div></div>`;
    }
    syncURL();
  }

  $("#sort").innerHTML = SORTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
  $("#sort").addEventListener("change", (e) => { f.sort = e.target.value; render({ keepForm: true }); });
  bindForm(desk, () => f, (N) => { f = N; render({ keepForm: true }); });
  document.addEventListener("click", (e) => {
    const r = e.target.closest("[data-remove]"); if (r) { removeChip(r.dataset.remove); render(); $("#showing").focus?.(); }
    if (e.target.closest("[data-clear]")) { const s = f.sort; f = blank(); f.sort = s; render(); }
  });
  document.addEventListener("rf:sim", () => render({ keepForm: true }));

  // Mobile sheets
  $("#open-filters").addEventListener("click", (e) => {
    let draft = { ...f, type: [...f.type], decade: [...f.decade] };
    const { el, close } = overlay(`<div class="scrim"><div class="sheet" role="dialog" aria-labelledby="fs-title">
      <div class="sheet__head"><h2 id="fs-title" class="h4">Filters</h2><button class="icon-btn" data-close aria-label="Close filters">${icon("close")}</button></div>
      <div class="sheet__body filters"><form id="filters-mobile" novalidate></form></div>
      <div class="sheet__foot"><button type="button" class="btn btn--secondary" data-reset>Clear all</button><button type="button" class="btn btn--primary" data-apply></button></div>
    </div></div>`, { label: "Filters", returnFocus: e.currentTarget });
    const form = $("#filters-mobile", el);
    const paint = (keep) => {
      const active = keep && document.activeElement && document.activeElement.id;
      form.innerHTML = filtersHTML(draft, "m-");
      $("[data-apply]", el).textContent = `Show ${results(draft).length} pieces`;
      if (active && document.getElementById(active)) document.getElementById(active).focus();
    };
    paint();
    bindForm(form, () => draft, (N) => { draft = N; paint(true); });
    $("[data-reset]", el).addEventListener("click", () => { const s = draft.sort; draft = blank(); draft.sort = s; draft.q = f.q; paint(); });
    $("[data-apply]", el).addEventListener("click", () => { f = draft; close(); render(); });
  });
  $("#open-sort").addEventListener("click", (e) => {
    const { el, close } = overlay(`<div class="scrim"><div class="sheet" role="dialog" aria-labelledby="ss-title">
      <div class="sheet__head"><h2 id="ss-title" class="h4">Sort</h2><button class="icon-btn" data-close aria-label="Close sort">${icon("close")}</button></div>
      <div class="sheet__body" role="radiogroup" aria-labelledby="ss-title">${SORTS.map(([v, l]) => `<div class="radio-card" role="radio" tabindex="0" aria-checked="${f.sort === v}" data-v="${v}"><div class="radio-card__head"><span class="radio-card__dot"></span><span class="radio-card__title">${l}</span></div></div>`).join("")}</div>
    </div></div>`, { label: "Sort", returnFocus: e.currentTarget });
    el.addEventListener("click", (ev) => { const r = ev.target.closest("[data-v]"); if (!r) return; f.sort = r.dataset.v; close(); render(); });
    el.addEventListener("keydown", (ev) => { const r = ev.target.closest("[data-v]"); if (r && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); r.click(); } });
  });

  render();
})();
