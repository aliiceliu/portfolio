// Home page (index.html), styles in assets/css/home-profile.css:
//  - the note bubble over the photo rotates between two lines (pauses on hover)
//  - the photo opens Alice's intro video as a story: seek, speed, pause, mute, swipe down or Esc to close
//  - the playground strip holds still while its row slides sideways (desktop only)

/* Rotating note */
(() => {
  const text = document.querySelector(".pf-note__text");
  if (!text) return;
  const lines = ["I move between design, code, and AI", "Welcome! Tap my photo for a quick hello"];
  let i = 0, paused = false;
  const head = text.closest(".hp-head");
  head.addEventListener("pointerenter", () => { paused = true; });
  head.addEventListener("pointerleave", () => { paused = false; });
  setInterval(() => {
    if (paused || document.hidden) return;
    text.classList.add("is-out");
    setTimeout(() => { i = (i + 1) % lines.length; text.textContent = lines[i]; text.classList.remove("is-out"); }, 300);
  }, 4500);
})();

/* Story = intro video */
(() => {
  const ring = document.querySelector(".pf-ring"), dlg = document.querySelector(".st");
  if (!ring || !dlg || typeof dlg.showModal !== "function") return;
  const v = dlg.querySelector(".st__video"), seek = dlg.querySelector(".st__seek"), timeEl = dlg.querySelector(".st__time"), speedBtn = dlg.querySelector(".st__speed");
  const pauseBtn = dlg.querySelector(".st__pause"), muteBtn = dlg.querySelector(".st__mute");
  const fmt = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
  const SPEEDS = [1, 1.25, 1.5, 2], KEY = "aliceStorySeen", FALLBACK = 54.7;
  let dragging = false, raf = 0;
  try { if (localStorage.getItem(KEY)) ring.classList.add("is-seen"); } catch {}
  const icons = {
    pause: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>',
    sound: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8z" fill="currentColor"/><path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.8 5.2a6.5 6.5 0 0 1 0 9.6"/></svg>',
    muted: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8z" fill="currentColor"/><path d="M13.5 8l4 4M17.5 8l-4 4"/></svg>',
  };
  const sync = () => {
    pauseBtn.innerHTML = v.paused ? icons.play : icons.pause; pauseBtn.setAttribute("aria-label", v.paused ? "Play" : "Pause");
    muteBtn.innerHTML = v.muted ? icons.muted : icons.sound; muteBtn.setAttribute("aria-label", v.muted ? "Unmute" : "Mute");
  };
  const paint = () => {
    const d = v.duration || FALLBACK, t = v.currentTime;
    if (!dragging) seek.value = Math.round((t / d) * 1000);
    seek.style.setProperty("--p", seek.value / 10 + "%");
    timeEl.textContent = fmt(t) + " / " + fmt(d);
    seek.setAttribute("aria-valuetext", fmt(t) + " of " + fmt(d));
  };
  const tick = () => { paint(); raf = requestAnimationFrame(tick); };

  // drag (or arrow keys) to jump around
  seek.addEventListener("input", () => { v.currentTime = (seek.value / 1000) * (v.duration || FALLBACK); paint(); });
  seek.addEventListener("pointerdown", () => { dragging = true; seek.classList.add("is-drag"); });
  const endDrag = () => { dragging = false; seek.classList.remove("is-drag"); };
  seek.addEventListener("pointerup", endDrag); seek.addEventListener("pointercancel", endDrag); seek.addEventListener("blur", endDrag);

  // speed: 1x -> 1.25x -> 1.5x -> 2x -> 1x
  const setSpeed = (r) => { v.playbackRate = r; v.defaultPlaybackRate = r; speedBtn.textContent = r + "×"; speedBtn.setAttribute("aria-label", "Playback speed: " + r + " times"); };
  speedBtn.addEventListener("click", () => setSpeed(SPEEDS[(SPEEDS.indexOf(v.playbackRate) + 1) % SPEEDS.length] || 1));

  const open = () => {
    dlg.showModal(); v.currentTime = 0; v.muted = false; setSpeed(1);
    v.play().catch(() => { v.muted = true; return v.play().catch(() => {}); }).finally(sync); // with sound if the browser allows it
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); sync();
  };
  const close = () => {
    v.pause(); cancelAnimationFrame(raf); if (dlg.open) dlg.close();
    try { localStorage.setItem(KEY, "1"); } catch {}
    ring.classList.add("is-seen"); ring.focus();
  };
  const toggle = () => { v.paused ? v.play() : v.pause(); };
  let holdTimer = 0, wasHold = false, y0 = null, x0 = 0, heldPaused = false;

  ring.addEventListener("click", open);
  v.addEventListener("play", sync); v.addEventListener("pause", sync); v.addEventListener("volumechange", sync);
  v.addEventListener("ended", close);
  dlg.querySelector(".st__close").addEventListener("click", close);
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  pauseBtn.addEventListener("click", toggle);
  muteBtn.addEventListener("click", () => { v.muted = !v.muted; });
  dlg.querySelector(".st__tap--prev").addEventListener("click", () => { if (!wasHold) { v.currentTime = 0; v.play(); } });
  dlg.querySelector(".st__tap--next").addEventListener("click", () => { if (!wasHold) toggle(); });
  dlg.addEventListener("keydown", (e) => {
    if (e.target === seek) return;
    if (e.key === " " || e.key === "k") { e.preventDefault(); toggle(); } else if (e.key === "m") v.muted = !v.muted;
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.classList.contains("st__stage")) close(); });

  // hold to pause, swipe down to close
  const card = dlg.querySelector(".st__card");
  card.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".st__who, .st__bars")) return;
    wasHold = false; y0 = e.clientY; x0 = e.clientX;
    holdTimer = setTimeout(() => { wasHold = true; if (!v.paused) { v.pause(); heldPaused = true; } }, 220);
  });
  const up = (e) => {
    clearTimeout(holdTimer);
    if (heldPaused) { v.play(); heldPaused = false; }
    if (y0 !== null) {
      const dy = e.clientY - y0, dx = e.clientX - x0;
      if (dy > 90 && dy > Math.abs(dx)) { wasHold = true; close(); }
      card.style.transform = "";
    }
    y0 = null; setTimeout(() => { wasHold = false; }, 0);
  };
  card.addEventListener("pointermove", (e) => {
    if (y0 === null || e.pointerType !== "touch") return;
    const dy = Math.max(0, e.clientY - y0);
    if (dy > 8) { clearTimeout(holdTimer); card.style.transform = `translateY(${dy}px) scale(${1 - dy / 2000})`; }
  });
  card.addEventListener("pointerup", up); card.addEventListener("pointercancel", up);
})();

/* Playground strip: the section holds still while its row slides sideways, 1px of scroll = 1px of slide.
   Scrolling back up rewinds it, and it is back at the start exactly when the section lets go. */
(() => {
  const row = document.querySelector(".hp-strip__row"), strip = row && row.closest(".hp-strip"), pin = strip && strip.parentElement;
  if (!row || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const phone = matchMedia("(max-width: 809.98px)");
  let travel = 0, stickTop = 0, ticking = false;
  const gutter = () => { strip.style.setProperty("--g", "0px"); strip.style.setProperty("--g", strip.getBoundingClientRect().left + "px"); };
  const update = () => {
    ticking = false;
    if (!travel) return;
    const t = Math.min(1, Math.max(0, (stickTop - pin.getBoundingClientRect().top) / travel));
    row.style.transform = `translate3d(${-t * travel}px,0,0)`;
  };
  const layout = () => {
    gutter();
    if (phone.matches) { pin.style.height = ""; strip.style.position = ""; row.style.transform = ""; travel = 0; return; }
    pin.style.height = "";
    travel = Math.max(0, row.scrollWidth - row.clientWidth);
    stickTop = Math.max(24, Math.min(96, (innerHeight - strip.offsetHeight) / 2));
    strip.style.position = "sticky"; strip.style.top = stickTop + "px";
    pin.style.height = strip.offsetHeight + travel + "px";
    // if the page is too short to finish the slide, add just enough scroll room (the section stays put meanwhile)
    const needed = pin.getBoundingClientRect().top + scrollY - stickTop + travel;
    const short = needed - (document.documentElement.scrollHeight - innerHeight);
    if (short > 0) pin.style.height = strip.offsetHeight + travel + short + 8 + "px";
    update();
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", layout);
  phone.addEventListener("change", layout);
  addEventListener("load", layout);
  layout();
})();
