/* Enlarge a before/after slider: the expand button on .cs-ba opens a full-screen copy
   that still slides. Esc, the close button or a click on the backdrop closes it. */
(function () {
  var open = null;

  function close() {
    if (!open) return;
    var o = open; open = null;
    if (o.sync) o.sync();
    o.box.remove();
    document.documentElement.style.overflow = o.overflow;
    document.removeEventListener("keydown", onKey, true);
    if (o.from && o.from.isConnected) o.from.focus({ preventScroll: true });
  }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (open && open.go && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault(); open.go(open.at() + (e.key === "ArrowRight" ? 1 : -1)); return;
    }
    if (e.key === "Tab" && open) {           // keep focus inside the viewer
      var f = open.box.querySelectorAll("button, input");
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  function ratioOf(slider) {
    var ratio = (slider.getAttribute("data-full-ratio") || getComputedStyle(slider).aspectRatio).split("/").map(parseFloat);
    return ratio.length === 2 && ratio[1] ? ratio[0] / ratio[1] : 2;
  }

  // A full-screen copy of one slider: videos play, images load in full, the enlarge button goes.
  function copyOf(slider) {
    var copy = slider.cloneNode(true);
    copy.classList.add("cs-ba--zoomed");
    copy.querySelectorAll(".cs-ba__zoom").forEach(function (b) { b.remove(); });
    copy.querySelectorAll("img").forEach(function (i) { i.loading = "eager"; });
    copy.querySelectorAll("video").forEach(function (v) { v.muted = true; v.playsInline = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    copy.querySelectorAll("picture source").forEach(function (s) { s.remove(); }); // always the full image when enlarged
    return copy;
  }

  function show(slider, from) {
    close();
    var scope = slider.closest(".framer-Jaj3L, .framer-mu8mU");
    var car = slider.closest(".cs-car");
    if (car) return showCarousel(car, slider, from, scope);
    var r = ratioOf(slider);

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

    var copy = copyOf(slider);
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

  /* A slide from a carousel opens the whole carousel: swipe (or scroll sideways), the arrows or the
     arrow keys move between slides, each with its caption. Closing leaves the page carousel on the
     slide that was showing. */
  function showCarousel(car, slider, from, scope) {
    var slides = [].slice.call(car.querySelectorAll(".cs-car__slide"));
    var start = Math.max(0, slides.findIndex(function (s) { return s.contains(slider); }));
    var n = slides.length;

    var box = document.createElement("div");
    box.className = "cs-zoom cs-zoom--car " + (scope ? scope.classList[0] : "");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", car.getAttribute("aria-label") || "Enlarged images");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cs-zoom__close";
    btn.setAttribute("aria-label", "Close");

    var track = document.createElement("div");
    track.className = "cs-zoom__track";
    slides.forEach(function (s) {
      var cell = document.createElement("div");
      cell.className = "cs-zoom__slide";
      var ba = s.querySelector(".cs-ba, .cs-car__frame");   // an image frame, or the cropped recording
      if (ba) {
        var copy = copyOf(ba);
        copy.classList.add("cs-zoom__frame");
        // Keep the frame's shape from the page (the image sits inside it), so the slides line up.
        var shape = getComputedStyle(ba).aspectRatio.split("/").map(parseFloat);
        var r = shape.length === 2 && shape[1] ? shape[0] / shape[1] : ratioOf(ba);
        copy.style.aspectRatio = String(r);
        copy.style.setProperty("--zoom-ratio", r);
        cell.appendChild(copy);
      }
      var cap = s.querySelector(".cs-car__cap");
      if (cap) {
        var c = document.createElement("p");
        c.className = "cs-zoom__cap";
        c.textContent = cap.textContent;
        cell.appendChild(c);
      }
      track.appendChild(cell);
    });

    function at() { return Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / (track.clientWidth || 1)))); }
    function go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }

    var nav = document.createElement("div");
    nav.className = "cs-zoom__nav";
    var prev = document.createElement("button");
    prev.type = "button"; prev.className = "cs-zoom__arrow cs-zoom__arrow--prev"; prev.setAttribute("aria-label", "Previous");
    var count = document.createElement("span");
    count.className = "cs-zoom__count"; count.setAttribute("aria-live", "polite");
    var next = document.createElement("button");
    next.type = "button"; next.className = "cs-zoom__arrow cs-zoom__arrow--next"; next.setAttribute("aria-label", "Next");
    nav.appendChild(prev); nav.appendChild(count); nav.appendChild(next);
    prev.addEventListener("click", function () { go(at() - 1); });
    next.addEventListener("click", function () { go(at() + 1); });

    function update() {
      var i = at();
      count.textContent = (i + 1) + " / " + n;
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
    }
    track.addEventListener("scroll", update, { passive: true });

    var hint = document.createElement("p");
    hint.className = "cs-zoom__hint";
    hint.innerHTML = "<span class=\"cs-zoom__swipe\">Swipe to see more</span><span class=\"cs-zoom__turn\"> · Turn your phone sideways for a bigger view</span>";

    var stage = document.createElement("div");
    stage.className = "cs-zoom__stage";
    stage.appendChild(track);
    stage.appendChild(nav);
    stage.appendChild(hint);
    box.appendChild(stage);
    box.appendChild(btn);
    box.addEventListener("click", function (e) {
      var t = e.target;
      if (t === box || t === stage || t === track || (t.classList && t.classList.contains("cs-zoom__slide"))) close();
    });
    btn.addEventListener("click", close);

    var pageTrack = car.querySelector(".cs-car__track");
    open = {
      box: box, from: from, overflow: document.documentElement.style.overflow,
      go: go, at: at,
      sync: function () {
        if (!pageTrack) return;
        var first = pageTrack.children[0], second = pageTrack.children[1];
        var step = first && second ? second.offsetLeft - first.offsetLeft : pageTrack.clientWidth;
        var behavior = pageTrack.style.scrollBehavior;
        pageTrack.style.scrollBehavior = "auto";
        pageTrack.scrollLeft = at() * step;
        pageTrack.style.scrollBehavior = behavior;
      }
    };
    document.documentElement.style.overflow = "hidden";
    document.body.appendChild(box);
    track.scrollLeft = start * track.clientWidth;
    update();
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
