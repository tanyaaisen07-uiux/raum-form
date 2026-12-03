(function () {
  const { $, esc, products, designers, statusOf } = window.RF;
  $("#d-count").textContent = `${designers.length} designers`;
  $("#d-root").innerHTML = designers.map(d => {
    const list = products.filter(p => p.designer === d);
    const p0 = list[0];
    const avail = list.filter(p => ["available", "reserved-you"].includes(statusOf(p.id))).length;
    return `<article class="split reveal" style="padding-bottom:40px;margin-bottom:8px">
      <div><h2 class="h2"><a href="collection.html?designer=${encodeURIComponent(d)}" style="text-decoration:none">${esc(d)}</a></h2>
        <p class="body-sm t2 mt-8">${esc(p0.country)} · ${list.map(p => p.type).filter((v, i, a) => a.indexOf(v) === i).join(", ")}</p>
        <p class="caption t2 mt-4">${list.length} ${list.length === 1 ? "piece" : "pieces"} · ${avail} available now</p>
        <a class="link mt-16" href="collection.html?designer=${encodeURIComponent(d)}">See ${list.length === 1 ? "the piece" : "all pieces"}</a></div>
      <a href="product.html?id=${p0.id}" style="display:block;background:var(--bg-img)"><img src="${p0.card}" alt="${esc(p0.title)} by ${esc(d)}" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover"></a>
    </article>`;
  }).join("");
  window.RF.reveal();
})();
