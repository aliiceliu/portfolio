/* Enlarge a before/after slider: the expand button on .cs-ba opens a full-screen copy
   that still slides. Esc, the close button or a click on the backdrop closes it. */
(function () {
  var open = null;

  function close() {
    if (!open) return;
    var o = open; open = null;
    o.box.remove();
    document.documentElement.style.overflow = o.overflow;
    document.removeEventListener("keydown", onKey, true);
    if (o.from && o.from.isConnected) o.from.focus({ preventScroll: true });
  }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab" && open) {           // keep focus inside the viewer
      var f = open.box.querySelectorAll("button, input");
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  function show(slider, from) {
    close();
    var scope = slider.closest(".framer-Jaj3L, .framer-mu8mU");
    var ratio = (slider.getAttribute("data-full-ratio") || getComputedStyle(slider).aspectRatio).split("/").map(parseFloat);
    var r = ratio.length === 2 && ratio[1] ? ratio[0] / ratio[1] : 2;

    var box = document.createElement("div");
    box.className = "cs-zoom " + (scope ? scope.classList[0] : "");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Enlarged before and after images");
    box.style.setProperty("--zoom-ratio", r);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cs-zoom__close";
    btn.setAttribute("aria-label", "Close");

    var copy = slider.cloneNode(true);
    copy.classList.add("cs-ba--zoomed");
    copy.querySelectorAll(".cs-ba__zoom").forEach(function (b) { b.remove(); });
    copy.querySelectorAll("img").forEach(function (i) { i.loading = "eager"; });
    copy.querySelectorAll("picture source").forEach(function (s) { s.remove(); }); // always the full image when enlarged
    var range = copy.querySelector(".cs-ba__range");
    var orig = slider.querySelector(".cs-ba__range");
    if (range) {
      if (orig) range.value = orig.value;
      range.addEventListener("input", function () {
        copy.style.setProperty("--pos", range.value + "%");
        copy.setAttribute("data-moved", "");
      });
    }

    var hint = document.createElement("p");
    hint.className = "cs-zoom__hint";
    hint.innerHTML = range
      ? "Drag to compare<span class=\"cs-zoom__turn\"> · Turn your phone sideways for a bigger view</span>"
      : "<span class=\"cs-zoom__turn\">Turn your phone sideways for a bigger view</span>";

    var stage = document.createElement("div");
    stage.className = "cs-zoom__stage";
    stage.appendChild(copy);
    stage.appendChild(hint);
    box.appendChild(stage);
    box.appendChild(btn);
    box.addEventListener("click", function (e) { if (e.target === box || e.target === stage) close(); });
    btn.addEventListener("click", close);

    open = { box: box, from: from, overflow: document.documentElement.style.overflow };
    document.documentElement.style.overflow = "hidden";
    document.body.appendChild(box);
    document.addEventListener("keydown", onKey, true);
    btn.focus({ preventScroll: true });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".cs-ba__zoom");
    if (!b) return;
    var slider = b.closest(".cs-ba");
    if (slider) { e.preventDefault(); show(slider, b); }
  });
})();
