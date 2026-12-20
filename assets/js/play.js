// Play (play.html)
//  - Filter buttons over the board. Each tile has data-kind; "all" shows everything.
//  - Photo tiles are links to the large photo; a plain click opens it in a lightbox instead,
//    with arrows (buttons, arrow keys or a swipe) through the photos currently shown.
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

  // ---------- Lightbox ----------
  const links = () => [...board.querySelectorAll("a[data-lightbox]")].filter((a) => !a.closest("li").hidden);
  for (const a of board.querySelectorAll("a[data-lightbox]")) a.setAttribute("aria-haspopup", "dialog");

  let dialog, img, caption, count, prev, next, list = [], index = 0;
  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "play-lb";
    dialog.setAttribute("aria-label", "Photo");
    dialog.innerHTML = `
      <button type="button" class="play-lb__close" aria-label="Close">×</button>
      <button type="button" class="play-lb__prev" aria-label="Previous photo">←</button>
      <figure class="play-lb__figure"><img alt=""><figcaption><span></span><small></small></figcaption></figure>
      <button type="button" class="play-lb__next" aria-label="Next photo">→</button>`;
    document.body.append(dialog);
    img = dialog.querySelector("img");
    caption = dialog.querySelector("figcaption span");
    count = dialog.querySelector("figcaption small");
    prev = dialog.querySelector(".play-lb__prev");
    next = dialog.querySelector(".play-lb__next");
    dialog.querySelector(".play-lb__close").addEventListener("click", () => dialog.close());
    prev.addEventListener("click", () => show(index - 1));
    next.addEventListener("click", () => show(index + 1));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => document.documentElement.classList.remove("play-locked"));
    dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    });
    let x0 = null;
    dialog.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    dialog.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    });
  }

  function show(i) {
    index = (i + list.length) % list.length;
    const a = list[index], thumb = a.querySelector("img");
    img.src = thumb.currentSrc || thumb.src; // the small one shows at once, then the large one swaps in
    const large = new Image();
    large.onload = () => { if (list[index] === a) img.src = large.src; };
    large.src = a.href;
    img.alt = thumb.alt;
    caption.textContent = a.querySelector(".play-photo__caption").textContent;
    count.textContent = list.length > 1 ? `${index + 1} of ${list.length}` : "";
    prev.hidden = next.hidden = list.length < 2;
  }

  board.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-lightbox]");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!dialog) build();
    list = links();
    show(list.indexOf(a));
    document.documentElement.classList.add("play-locked");
    dialog.showModal();
  });
})();
