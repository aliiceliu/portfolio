// Play (play.html)
//  - Filter buttons over the board. Each tile has data-kind; "all" shows everything.
//  - Photo tiles are links to the large photo; a plain click opens it in a lightbox instead,
//    with arrows (buttons, arrow keys or a swipe) through the photos currently shown.
//  - Video tiles (data-video) play a muted preview while they're on screen, and open in the same lightbox as a player with sound.
//  - Each photo and video has its own link: opening one sets play.html#<name> (the file name without
//    "-lg"), and visiting that link opens it. Builds use the same pattern in explorations.js.
(() => {
  const board = document.querySelector(".play-board");
  if (!board) return;

  // ---------- Filters ----------
  const buttons = [...document.querySelectorAll(".play-filters button")];
  const tabs = document.querySelector(".play-filters");
  const motionOk = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  // One underline bar slides to the tab that's showing
  const bar = document.createElement("span");
  bar.className = "play-filters__bar";
  bar.setAttribute("aria-hidden", "true");
  tabs?.append(bar);
  const placeBar = (animate) => {
    const on = buttons.find((b) => b.getAttribute("aria-pressed") === "true");
    if (!on) return;
    if (!animate) bar.style.transition = "none";
    bar.style.width = `${on.offsetWidth}px`;
    bar.style.transform = `translateX(${on.offsetLeft}px)`;
    if (!animate) { bar.getBoundingClientRect(); bar.style.transition = ""; }
  };
  placeBar(false);
  addEventListener("resize", () => placeBar(false));
  document.fonts?.ready.then(() => placeBar(false));

  // Switching tabs slides the board sideways like a pager: a copy of the old tiles leaves one way while the
  // new tiles arrive from the other, as solid sheets on one fast-start curve. Everything the move needs
  // (the new tiles, their decoded photos, the scroll position) is ready before it begins, and video previews
  // wait until it ends, so the browser only has to move finished pictures.
  // The page returns to the top of the tiles first, if you'd scrolled past them.
  const EASE = "cubic-bezier(.22, 1, .36, 1)"; // starts fast, settles softly
  let sliding = null;
  const endSlide = () => {
    if (!sliding) return;
    sliding.clone.remove();
    board.getAnimations().forEach((a) => a.cancel());
    board.style.transform = "";
    board.style.opacity = "";
    sliding = null;
    resumePreviews();
  };
  const select = async (button) => {
    if (button.getAttribute("aria-pressed") === "true") return;
    const dir = Math.sign(buttons.indexOf(button) - buttons.findIndex((b) => b.getAttribute("aria-pressed") === "true"));
    const kind = button.dataset.kind;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
    placeBar(motionOk);
    button.scrollIntoView?.({ inline: "nearest", block: "nearest", behavior: motionOk ? "smooth" : "auto" });
    endSlide();

    // Where the page should be afterwards: the first tile just under the tabs
    const stick = parseFloat(getComputedStyle(tabs).top) || 0;
    const top = board.getBoundingClientRect().top + scrollY - stick - tabs.offsetHeight - 8;
    const target = scrollY > top ? Math.max(0, top) : scrollY;
    const filter = () => { for (const tile of board.children) tile.hidden = kind !== "all" && tile.dataset.kind !== kind; };
    if (!motionOk) { filter(); scrollTo(0, target); return; }

    // The old tiles stay behind as a picture of themselves, held where they were on screen
    const clone = board.cloneNode(true);
    clone.removeAttribute("aria-label");
    clone.setAttribute("aria-hidden", "true");
    clone.inert = true;
    clone.classList.add("play-board--leaving");
    clone.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    Object.assign(clone.style, { top: `${board.offsetTop + scrollY - target}px`, left: `${board.offsetLeft}px`, width: `${board.offsetWidth}px` });
    board.after(clone);
    sliding = { clone };
    stopPreviews();
    const far = (sign) => `translateX(calc(${sign * dir * 100}% + ${sign * dir * 24}px))`;
    board.style.opacity = "0.01"; // drawn in place but unseen, so the browser paints them before they move
    filter();
    scrollTo(0, target);

    // Let the new photos finish decoding and get one frame to be drawn, then move
    clone.querySelectorAll("img").forEach((img) => { img.loading = "eager"; });
    const photos = [...board.querySelectorAll("li:not([hidden]) img"), ...clone.querySelectorAll("li:not([hidden]) img")];
    await Promise.all(photos.map((img) => img.decode?.().catch(() => {})));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (sliding?.clone !== clone) return; // another tab was pressed meanwhile
    board.style.opacity = "";

    const opts = { duration: 320, easing: EASE, fill: "both" };
    clone.animate([{ transform: "none" }, { transform: far(-1) }], opts);
    const arrive = board.animate([{ transform: far(1) }, { transform: "none" }], opts);
    arrive.finished.then(() => { if (sliding?.clone === clone) endSlide(); }, () => {});
  };
  for (const button of buttons) button.addEventListener("click", () => select(button));

  // Phones: swiping the board sideways moves to the next or previous tab
  let swipe = null;
  board.addEventListener("touchstart", (e) => { swipe = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  board.addEventListener("touchend", (e) => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const now = buttons.findIndex((b) => b.getAttribute("aria-pressed") === "true");
    const next = buttons[now + (dx < 0 ? 1 : -1)];
    if (next) select(next);
  }, { passive: true });

  // ---------- Video previews ----------
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const previews = [...board.querySelectorAll("a[data-video]")].map((a) => {
    const video = a.querySelector("video");
    video.addEventListener("playing", () => video.classList.add("is-playing"));
    video.addEventListener("pause", () => video.classList.remove("is-playing"));
    return {
      a,
      play() {
        if (calm || sliding) return; // while the board slides, previews wait (resumePreviews)
        if (!video.getAttribute("src")) { video.preload = "auto"; video.src = a.href; }
        video.play().catch(() => {});
      },
      stop() { video.pause(); video.classList.remove("is-playing"); },
    };
  });
  const stopPreviews = () => previews.forEach((v) => v.stop());
  // After a slide: start the previews of tiles that are mostly on screen
  const resumePreviews = () => {
    if (dialog && dialog.open) return;
    for (const v of previews) {
      if (v.a.closest("li").hidden) continue;
      const r = v.a.getBoundingClientRect();
      const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (r.height && seen / r.height >= 0.6) v.play();
    }
  };
  // Every device: the preview plays on mute while the tile is mostly on screen, so it reads as a video
  if (previews.length) {
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const v = previews.find((p) => p.a === entry.target);
        if (entry.isIntersecting && !(dialog && dialog.open)) v.play(); else v.stop();
      }
    }, { threshold: 0.6 });
    previews.forEach((v) => seen.observe(v.a));
  }

  // ---------- Lightbox ----------
  const links = () => [...board.querySelectorAll("a[data-lightbox]")].filter((a) => !a.closest("li").hidden);
  const nameOf = (a) => a.getAttribute("href").split("/").pop().replace(/\.[^.]+$/, "").replace(/-lg$/, "");
  const setHash = (name) => history.replaceState(null, "", name ? `#${name}` : location.pathname + location.search);
  for (const a of board.querySelectorAll("a[data-lightbox]")) a.setAttribute("aria-haspopup", "dialog");

  let dialog, img, player, caption, count, prev, next, list = [], index = 0;
  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "play-lb";
    dialog.setAttribute("aria-label", "Photo");
    dialog.innerHTML = `
      <button type="button" class="play-lb__close" aria-label="Close">×</button>
      <button type="button" class="play-lb__prev" aria-label="Previous photo">←</button>
      <figure class="play-lb__figure"><img alt=""><video controls playsinline preload="auto" hidden></video><figcaption><span></span><small></small></figcaption></figure>
      <button type="button" class="play-lb__next" aria-label="Next photo">→</button>`;
    document.body.append(dialog);
    img = dialog.querySelector("img");
    player = dialog.querySelector("video");
    caption = dialog.querySelector("figcaption span");
    count = dialog.querySelector("figcaption small");
    prev = dialog.querySelector(".play-lb__prev");
    next = dialog.querySelector(".play-lb__next");
    dialog.querySelector(".play-lb__close").addEventListener("click", () => dialog.close());
    prev.addEventListener("click", () => show(index - 1));
    next.addEventListener("click", () => show(index + 1));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => { player.pause(); document.documentElement.classList.remove("play-locked"); setHash(""); });
    dialog.addEventListener("keydown", (e) => {
      if (e.target === player) return; // arrow keys seek the video
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    });
    let x0 = null;
    dialog.addEventListener("touchstart", (e) => { x0 = e.target === player ? null : e.touches[0].clientX; }, { passive: true }); // scrubbing isn't a swipe
    dialog.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    });
  }

  function show(i) {
    index = (i + list.length) % list.length;
    const a = list[index], thumb = a.querySelector("img");
    const isVideo = "video" in a.dataset;
    dialog.setAttribute("aria-label", isVideo ? "Video" : "Photo");
    img.hidden = isVideo;
    player.hidden = !isVideo;
    if (isVideo) {
      if (player.getAttribute("src") !== a.getAttribute("href")) { player.poster = thumb.currentSrc || thumb.src; player.src = a.getAttribute("href"); }
      player.setAttribute("aria-label", thumb.alt);
      player.currentTime = 0;
      player.play().catch(() => {}); // a click started it, so sound is allowed
    } else {
      player.pause();
      img.src = thumb.currentSrc || thumb.src; // the small one shows at once, then the large one swaps in
      const large = new Image();
      large.onload = () => { if (list[index] === a) img.src = large.src; };
      large.src = a.href;
      img.alt = thumb.alt;
    }
    caption.textContent = a.querySelector(".play-photo__caption").textContent;
    count.textContent = list.length > 1 ? `${index + 1} of ${list.length}` : "";
    prev.hidden = next.hidden = list.length < 2;
    setHash(nameOf(a));
  }

  function openAt(a) {
    if (!dialog) build();
    stopPreviews();
    list = links();
    show(list.indexOf(a));
    document.documentElement.classList.add("play-locked");
    dialog.showModal();
  }

  board.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-lightbox]");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openAt(a);
  });

  // A shared link (play.html#mount-si) opens that photo or video. Unknown names are left to explorations.js.
  const shared = decodeURIComponent(location.hash.slice(1));
  const target = shared && [...board.querySelectorAll("a[data-lightbox]")].find((a) => nameOf(a) === shared);
  if (target) openAt(target);
})();
