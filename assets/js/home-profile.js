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
  // Switch soon after load so visitors see both lines right away, then keep a quick rhythm.
  const swap = () => {
    if (!paused && !document.hidden) {
      text.classList.add("is-out");
      setTimeout(() => { i = (i + 1) % lines.length; text.textContent = lines[i]; text.classList.remove("is-out"); }, 300);
    }
    setTimeout(swap, 2000);
  };
  setTimeout(swap, 1500);
})();

/* Story = intro video */
(() => {
  const ring = document.querySelector(".pf-ring"), dlg = document.querySelector(".st");
  if (!ring || !dlg || typeof dlg.showModal !== "function") return;
  const v = dlg.querySelector(".st__video"), seek = dlg.querySelector(".st__seek"), timeEl = dlg.querySelector(".st__time"), progEl = dlg.querySelector(".st__prog i"), speedBtn = dlg.querySelector(".st__speed");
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
    progEl.style.transform = `scaleX(${Math.min(1, t / d)})`;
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

  // The card grows out of the avatar on open and shrinks back into it on close.
  const card = dlg.querySelector(".st__card"), face = dlg.querySelector(".st__face"), avatar = ring.querySelector(".hp-avatar");
  const ui = [...dlg.querySelectorAll(".st__who, .st__bars, .st__prog")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let anims = [], closing = false;
  const stopAnims = () => { anims.forEach((a) => a.cancel()); anims = []; };
  const geometry = () => {
    const box = card.parentElement.getBoundingClientRect(), a = avatar.getBoundingClientRect();
    const w = card.offsetWidth, h = card.offsetHeight, s = a.width / w;
    const dx = a.left + a.width / 2 - (box.left + w / 2), dy = a.top + a.height / 2 - (box.top + h / 2);
    const radius = getComputedStyle(card).borderTopLeftRadius;
    return { far: `translate(${dx}px, ${dy}px) scale(${s})`, circle: `inset(${(h - w) / 2}px 0px round ${w / 2}px)`, full: `inset(0px 0px round ${radius})` };
  };
  const backdrop = (from, to, ms) => { try { anims.push(dlg.animate({ opacity: [from, to] }, { duration: ms, fill: "forwards", pseudoElement: "::backdrop" })); } catch {} };
  // Open: a round bubble leaves the avatar (the photo dissolving into the video inside it), then opens into the card.
  const grow = () => {
    stopAnims();
    const g = geometry();
    const done = card.animate([{ transform: g.far }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(.22,1,.36,1)" });
    anims.push(done);
    anims.push(card.animate([{ clipPath: g.circle }, { clipPath: g.circle, offset: .22 }, { clipPath: g.full }], { duration: 400, easing: "cubic-bezier(.4,0,.2,1)" }));
    anims.push(face.animate({ opacity: [1, 1, 0], offset: [0, .06, .3] }, { duration: 400, fill: "forwards" }));
    ui.forEach((el) => anims.push(el.animate({ opacity: [0, 1] }, { duration: 200, delay: 220, fill: "backwards" })));
    backdrop(0, 1, 260);
    return done.finished;
  };
  // Close: the card rounds back into a bubble, the photo returns, and it lands on the avatar.
  const shrink = () => {
    stopAnims();
    const g = geometry(), from = card.style.transform || "none";
    card.style.transform = "";
    const done = card.animate([{ transform: from }, { transform: g.far }], { duration: 340, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    anims.push(done);
    anims.push(card.animate([{ clipPath: g.full }, { clipPath: g.circle, offset: .6 }, { clipPath: g.circle }], { duration: 340, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }));
    anims.push(face.animate({ opacity: [0, 0, 1] , offset: [0, .35, .7] }, { duration: 340, fill: "forwards" }));
    ui.forEach((el) => anims.push(el.animate({ opacity: [1, 0] }, { duration: 120, fill: "forwards" })));
    backdrop(1, 0, 340);
    return done.finished;
  };

  // Scrubber shows at the start, hides after a moment of no movement while playing, and returns on movement or a touch.
  // It stays while paused, hovered, dragged or focused; leaving the video with the mouse hides it at once.
  const bars = dlg.querySelector(".st__bars");
  let idleTimer = 0, overBars = false, mouseOut = false, opening = false;
  const canHide = () => !v.paused && !dragging && !overBars;
  const wake = () => {
    card.classList.remove("is-idle"); clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (canHide()) card.classList.add("is-idle"); }, 2500);
  };
  card.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mouseOut = false; wake(); } });
  card.addEventListener("pointerdown", wake);
  const hideNow = () => { clearTimeout(idleTimer); if (canHide()) card.classList.add("is-idle"); };
  card.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !opening) { mouseOut = true; hideNow(); } }); // the card growing out from under the mouse isn't the mouse leaving
  bars.addEventListener("pointerenter", () => { overBars = true; wake(); });
  bars.addEventListener("pointerleave", () => { overBars = false; wake(); });
  v.addEventListener("pause", wake); v.addEventListener("play", () => (mouseOut ? hideNow() : wake()));
  seek.addEventListener("pointerup", wake);

  const open = () => {
    if (dlg.open) return;
    dlg.showModal(); v.currentTime = 0; v.muted = false; setSpeed(1); mouseOut = false; wake();
    // with sound if the browser allows it; started once the card has grown, so the video's start-up can't stutter the motion
    const start = () => { if (dlg.open && !closing) v.play().catch(() => { v.muted = true; return v.play().catch(() => {}); }).finally(sync); };
    if (still.matches) start(); else { opening = true; const ready = () => { opening = false; start(); }; grow().then(ready, ready); }
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); sync();
  };
  const finish = () => {
    cancelAnimationFrame(raf); if (dlg.open) dlg.close();
    stopAnims(); card.style.transform = ""; closing = false; clearTimeout(idleTimer); card.classList.remove("is-idle");
    try { localStorage.setItem(KEY, "1"); } catch {}
    ring.classList.add("is-seen"); ring.focus();
  };
  const close = () => {
    if (closing || !dlg.open) return;
    v.pause();
    if (still.matches) { finish(); return; }
    closing = true;
    shrink().then(finish, finish);
  };
  const toggle = () => { v.paused ? v.play() : v.pause(); };
  // start fetching the poster as soon as someone heads for the photo
  ring.addEventListener("pointerenter", () => { if (v.preload === "none") v.preload = "metadata"; }, { once: true });
  // and decode the poster while the page is idle, so the first open doesn't hitch
  const warm = () => { const img = new Image(); img.src = v.poster; img.decode?.().catch(() => {}); };
  addEventListener("load", () => ("requestIdleCallback" in window ? requestIdleCallback(warm, { timeout: 3000 }) : setTimeout(warm, 1500)), { once: true });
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
    if (dy > 8 && !closing) { clearTimeout(holdTimer); card.style.transform = `translateY(${dy}px) scale(${1 - dy / 2000})`; }
  });
  card.addEventListener("pointerup", up); card.addEventListener("pointercancel", up);
})();

/* Intro (first visit in a session) and boards fading up as they scroll in. The page head adds .hp-motion and .hp-intro. */
(() => {
  const root = document.documentElement;
  if (root.classList.contains("hp-intro")) {
    try { sessionStorage.setItem("hpIntro", "1"); } catch {}
    setTimeout(() => root.classList.remove("hp-intro"), 2400);
  }
  if (!root.classList.contains("hp-motion")) return;
  if (!("IntersectionObserver" in window)) { root.classList.remove("hp-motion"); return; }
  const wide = matchMedia("(min-width: 810px)");
  const boards = [...document.querySelectorAll(".hp-boards > li")];
  boards.forEach((li, i) => li.style.setProperty("--d", wide.matches && i % 2 ? "90ms" : "0ms"));
  const row = document.querySelector(".hp-strip__row");
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    if (e.target === row) [...row.children].forEach((li, i) => { li.style.setProperty("--d", i * 90 + "ms"); li.classList.add("is-in"); });
    else e.target.classList.add("is-in");
  }), { rootMargin: "0px 0px -10% 0px" });
  boards.forEach((li) => seen.observe(li));
  // desktop: the playground cards come in together (they share one sliding row); phone: one by one
  if (row) { if (wide.matches) seen.observe(row); else [...row.children].forEach((li) => seen.observe(li)); }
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
