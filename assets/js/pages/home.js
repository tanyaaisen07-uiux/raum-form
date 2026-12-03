(function () {
  const { $, products, designers, card, esc } = window.RF;
  const pick = ["lounge-chair-no-7", "sofa-lunde", "globe-floor-lamp", "pedestal-table-rund"];
  function render() {
    $("#new-cards").innerHTML = pick.map(id => card(products.find(p => p.id === id))).join("");
  }
  render();
  document.addEventListener("rf:sim", render);
  $("#designer-list").innerHTML = designers.map(d => {
    const n = products.filter(p => p.designer === d).length;
    return `<a href="collection.html?designer=${encodeURIComponent(d)}">${esc(d)}<span>${n} ${n === 1 ? "piece" : "pieces"}</span></a>`;
  }).join("");
})();
