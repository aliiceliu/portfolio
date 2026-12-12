// Home page behaviour (styles in assets/css/home.css).
//  - Anything with data-ask opens Miam Miam (the cat chat) with that question.
//  - Urban Design System card: the color token types itself out like a typewriter while the card is
//    on screen, pauses, erases, and repeats. With reduced motion the still thumbnail shows instead.
//  - The work folders fan out from a stack as they come into view.
(() => {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.("[data-ask]");
    if (!trigger) return;
    window.dispatchEvent(new CustomEvent("miam:ask", { detail: { question: trigger.dataset.ask } }));
  });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // ---------- Pause looping motion (flower, name glow, Coming soon dot) while it's off screen ----------
  if ("IntersectionObserver" in window) {
    const idle = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
    });
    document.querySelectorAll(".home .hero, .home .folder--soon").forEach((el) => idle.observe(el));
  }

  // ---------- Folders: stacked, then dealt out into place ----------
  const grid = document.querySelector(".folders");
  if (grid && "IntersectionObserver" in window) {
    const items = [...grid.children];
    const wide = window.matchMedia("(min-width: 810px)").matches;
    const tilts = [-5, 3, -2, 6];
    grid.classList.add("is-waiting");
    if (wide) {
      // Each folder is moved onto one pile, centred over the first row, slightly askew, first on top.
      const box = grid.getBoundingClientRect();
      const first = items[0].getBoundingClientRect();
      const pileX = box.left + box.width / 2;
      const pileY = first.top + first.height / 2;
      items.forEach((item, i) => {
        const r = item.getBoundingClientRect();
        const dx = pileX - (r.left + r.width / 2);
        const dy = pileY - (r.top + r.height / 2) + i * 6;
        item.style.transform = `translate(${dx}px, ${dy}px) rotate(${tilts[i % tilts.length]}deg) scale(.94)`;
        item.style.zIndex = String(items.length - i);
        item.style.position = "relative";
      });
    } else {
      items.forEach((item) => { item.style.transform = "translateY(48px)"; item.style.opacity = "0"; });
    }
    const release = (item, delay) => {
      item.style.transitionDelay = `${delay}ms`;
      item.style.transform = "";
      item.style.opacity = "";
      const done = (e) => {
        if (e.target !== item || e.propertyName !== "transform") return;
        item.removeEventListener("transitionend", done);
        // Drop the GPU layer once settled, so hover and the typewriter paint normally again.
        item.style.transitionDelay = ""; item.style.zIndex = ""; item.style.willChange = "";
      };
      item.addEventListener("transitionend", done);
    };
    // Each folder gets its own GPU layer while it moves, so the deal-out is a
    // cheap slide of a finished picture instead of a repaint every frame.
    items.forEach((item) => { item.style.willChange = "transform, opacity"; });
    requestAnimationFrame(() => requestAnimationFrame(() => grid.classList.remove("is-waiting")));
    if (wide) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        // Deal out almost at once, one quickly after another.
        items.forEach((item, i) => release(item, 40 + i * 70));
      }, { rootMargin: "0px 0px -25% 0px" }); // once the pile's top is past 3/4 of the screen: a small scroll, never on load
      observer.observe(grid);
    } else {
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          release(entry.target, 0);
        }
      }, { rootMargin: "0px 0px -10% 0px" });
      items.forEach((item) => observer.observe(item));
    }
  }
  for (const name of document.querySelectorAll(".type__name")) {
    const text = name.dataset.text;
    const out = name.querySelector(".type__out");
    const split = "surface-".length; // the prefix is drawn lighter, like a namespace
    // Two text nodes made once and then edited in place. Changing their .data
    // is a characterData change, so it doesn't rebuild the DOM or wake the
    // site-wide childList observers on every keystroke.
    const dim = document.createElement("span");
    dim.className = "dim";
    const dimText = document.createTextNode("");
    const restText = document.createTextNode("");
    dim.append(dimText);
    out.replaceChildren(dim, restText);
    const paint = (count) => {
      const typed = text.slice(0, count);
      dimText.data = typed.slice(0, split);
      restText.data = typed.slice(split);
    };
    let count = 0;
    let direction = 1;
    let timer = null;
    const tick = () => {
      count += direction;
      paint(count);
      let wait = direction > 0 ? 75 + Math.random() * 70 : 28;
      if (count >= text.length) { direction = -1; wait = 2600; }
      else if (count <= 0) { direction = 1; wait = 700; }
      timer = setTimeout(tick, wait);
    };
    paint(0);
    // The first time, wait for the folders to finish dealing out so the two don't share frames.
    let firstStart = 950;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !timer) { timer = setTimeout(tick, firstStart); firstStart = 400; }
      else if (!entry.isIntersecting && timer) { clearTimeout(timer); timer = null; }
    }, { threshold: 0.4 }).observe(name);
  }
})();
