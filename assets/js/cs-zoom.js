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
    copy.querySelectorAll("video").forEach(function (v) { v.muted = true; v.playsInline = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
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

/* Questionnaire hours explorations: each recording plays only while its card is hovered or focused,
   and goes back to the start when the pointer leaves. */
(function () {
  function card(e) { return e.target.closest && e.target.closest(".cs-hv__card, .cs-hv__before"); }
  function play(c) {
    c.querySelectorAll("video").forEach(function (v) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
  }
  function stop(c) {
    if (c.classList.contains("cs-hv__card--final") && !still) return; // keeps looping
    c.querySelectorAll("video").forEach(function (v) { v.pause(); v.currentTime = 0; });
  }
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The final design loops on its own; with reduced motion it waits for a hover like the others.
  document.addEventListener("play", function (e) {
    var c = e.target.closest && e.target.closest(".cs-hv__card--final, .cs-ap .cs-ba--ap");
    if (still && c && !c.matches(":hover, :focus-within")) e.target.pause();
  }, true);
  document.addEventListener("pointerover", function (e) {
    var c = card(e); if (c && !(e.relatedTarget && c.contains(e.relatedTarget))) play(c);
  });
  document.addEventListener("pointerout", function (e) {
    var c = card(e); if (c && !(e.relatedTarget && c.contains(e.relatedTarget))) stop(c);
  });
  document.addEventListener("focusin", function (e) { var c = card(e); if (c) play(c); });
  document.addEventListener("focusout", function (e) { var c = card(e); if (c && !c.contains(e.relatedTarget)) stop(c); });
})();
