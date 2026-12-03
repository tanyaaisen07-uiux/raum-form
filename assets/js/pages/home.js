(function () {
  const v = document.getElementById("hero-video"), btn = document.getElementById("hero-pause");
  if (v) {
    v.src = "assets/video/lounge" + (matchMedia("(max-width: 1023px)").matches ? "-960" : "") + ".mp4";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { v.autoplay = true; v.play().catch(() => {}); }
    btn.hidden = false;
    const label = () => { btn.textContent = v.paused ? "Play video" : "Pause video"; };
    v.addEventListener("play", label); v.addEventListener("pause", label); label();
    btn.addEventListener("click", () => v.paused ? v.play() : v.pause());
  }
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
