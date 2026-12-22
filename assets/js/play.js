// Play (play.html)
//  - Filter buttons over the board. Each tile has data-kind; "all" shows everything.
//  - Photo tiles are links to the large photo; a plain click opens it in a lightbox instead,
//    with arrows (buttons, arrow keys or a swipe) through the photos currently shown.
//  - Video tiles (data-video) play a muted preview on hover or focus (on touch screens, while
//    on screen) and open in the same lightbox as a player with sound.
//  - Each photo and video has its own link: opening one sets play.html#<name> (the file name without
//    "-lg"), and visiting that link opens it. Builds use the same pattern in explorations.js.
(() => {
  const board = document.querySelector(".play-board");
  if (!board) return;

  // ---------- Filters ----------
  const buttons = [...document.querySelectorAll(".play-filters button")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const kind = button.dataset.kind;
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
      for (const tile of board.children) tile.hidden = kind !== "all" && tile.dataset.kind !== kind;
    });
  }

  // ---------- Video previews ----------
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const previews = [...board.querySelectorAll("a[data-video]")].map((a) => {
    const video = a.querySelector("video");
    video.addEventListener("playing", () => video.classList.add("is-playing"));
    video.addEventListener("pause", () => video.classList.remove("is-playing"));
    return {
      a,
      play() {
        if (calm) return;
        if (!video.getAttribute("src")) { video.preload = "auto"; video.src = a.href; }
        video.play().catch(() => {});
      },
      stop() { video.pause(); video.classList.remove("is-playing"); },
    };
  });
  const stopPreviews = () => previews.forEach((v) => v.stop());
  if (canHover) {
    for (const v of previews) {
      v.a.addEventListener("mouseenter", v.play);
      v.a.addEventListener("mouseleave", v.stop);
      v.a.addEventListener("focus", v.play);
      v.a.addEventListener("blur", v.stop);
    }
  } else if (previews.length) {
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
