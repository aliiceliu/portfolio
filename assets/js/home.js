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
  // UDS thumbnail loop: an unstyled card gets its token → the same token themes
  // brands A, B, C → the verify check passes → wordmark. Runs only while on screen,
  // restarts from the top each time it comes back, and edits text nodes in place
  // (characterData changes) so the site-wide childList observers never wake.
  for (const root of document.querySelectorAll(".uds")) {
    const scenes = {
      brands: root.querySelector(".uds__s--brands"),
      check: root.querySelector(".uds__s--check"),
      end: root.querySelector(".uds__s--end"),
    };
    const token = "uds-color-bg-primary";
    const split = "uds-".length; // the namespace is drawn lighter
    const head = "uds-color-".length; // starts half typed, so the loop never opens on a pause
    const dim = document.createElement("span");
    dim.className = "dim";
    const dimText = document.createTextNode("");
    const restText = document.createTextNode("");
    dim.append(dimText);
    root.querySelector(".uds__out").replaceChildren(dim, restText);
    const paintToken = (n) => { const t = token.slice(0, n); dimText.data = t.slice(0, split); restText.data = t.slice(split); };
    const cmd = "npm run test:verify-ui";
    const cmdText = document.createTextNode("");
    root.querySelector(".uds__cmd").replaceChildren(cmdText);
    const button = root.querySelector(".uds__btn");
    const results = [...root.querySelectorAll(".uds__ok, .uds__pass")];

    let run = 0; // bumping this cancels whatever is in flight
    const wait = (ms, id) => new Promise((resolve, reject) => setTimeout(() => (id === run ? resolve() : reject()), ms));
    const show = (name) => {
      for (const [key, el] of Object.entries(scenes)) el.classList.toggle("is-on", key === name);
      root.dataset.scene = name;
    };
    const brand = (key) => {
      scenes.brands.dataset.brand = key; root.dataset.brand = key;
      if (key === "none") return;
      button.classList.remove("is-pop"); void button.offsetWidth; button.classList.add("is-pop");
    };
    const reset = () => {
      paintToken(head); cmdText.data = ""; brand("none");
      results.forEach((el) => el.classList.remove("is-in"));
      show("brands");
    };
    const loop = async (id) => {
      for (;;) {
        reset();
        await wait(120, id);
        for (let n = head + 1; n <= token.length; n++) { paintToken(n); await wait(38 + Math.random() * 34, id); }
        await wait(300, id); brand("a");
        await wait(1400, id); brand("b");
        await wait(1300, id); brand("c");
        await wait(1500, id);
        show("check");
        await wait(450, id);
        for (let n = 1; n <= cmd.length; n++) { cmdText.data = cmd.slice(0, n); await wait(30, id); }
        for (const el of results) { await wait(340, id); el.classList.add("is-in"); }
        await wait(1300, id);
        show("end");
        await wait(1800, id);
      }
    };
    reset();
    // The first time, wait for the folders to finish dealing out so the two don't share frames.
    let firstStart = 950;
    let running = false;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        const id = ++run;
        wait(firstStart, id).then(() => loop(id)).catch(() => {});
        firstStart = 300;
      } else if (!entry.isIntersecting && running) {
        running = false; run++; reset();
      }
    }, { threshold: 0.4 }).observe(root);
  }
})();
