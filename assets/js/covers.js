// Home case-study covers (index.html), styles in assets/css/covers.css.
// Each cover loops one real moment from the project while it is on screen:
//  - UDS: the brand theme picker switches the dashboard between brands
//  - Onboarding: un-pick Thursday, it becomes an exception, set its hours, save as default
//  - Shelf Life: ask the assistant, it reads the pantry and suggests a recipe from the app
//  - Playbooks: open Create automation, check Preview impact, resolve the same-day clash, see it land in the table
// Reduced motion shows each finished state instead.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // move a cover's cursor onto an element (center), in cover coordinates
  function point(cover, el, dx = .5, dy = .6) {
    const c = cover.getBoundingClientRect(), r = el.getBoundingClientRect(), cur = cover.querySelector(".cursor");
    cur.style.transform = `translate(${r.left - c.left + r.width * dx}px, ${r.top - c.top + r.height * dy}px)`;
  }
  async function click(cover) { const cur = cover.querySelector(".cursor"); cur.classList.add("press"); await wait(140); cur.classList.remove("press"); }

  const loops = {
    async uds(cover, alive) {
      const order = ["base", "resman", "inhabit", "anyone"], names = { base: "Base", resman: "ResMan", inhabit: "Inhabit", anyone: "AnyoneHome" };
      let i = 0;
      while (alive()) {
        i = (i + 1) % order.length;
        const k = order[i], sw = cover.querySelector(`[data-k="${k}"]`);
        point(cover, sw.querySelector("i"), .55, .7); await wait(650); if (!alive()) return;
        await click(cover);
        cover.dataset.t = k; cover.querySelector("[data-brand]").textContent = names[k];
        cover.querySelectorAll(".ud__sw span").forEach(s => s.classList.toggle("on", s === sw));
        await wait(1500);
      }
    },
    async onb(cover, alive) {
      // Loads with Mon–Fri picked, Sat and Sun as exceptions. Un-pick Thursday: it becomes an exception
      // and gets its own row. Set its hours with the arrows, then save as default.
      // The modal is taller than the cover, so the whole modal pans up to follow the cursor.
      const open = [...cover.querySelectorAll("[data-open] span")], ex = [...cover.querySelectorAll("[data-ex] span")];
      const ob = cover.querySelector(".ob"), thu = cover.querySelector("[data-thu]");
      const from = cover.querySelector("[data-from]"), val = from.querySelector(".ob__v"), up = from.querySelector("[data-up]");
      const check = cover.querySelector(".ob__check"), save = cover.querySelector("[data-save]");
      const fmt = h => `${h > 12 ? h - 12 : h} : 00 <b>${h >= 12 ? "PM" : "AM"}</b>`;
      const pan = (el, room = .07) => {   // bring el's bottom into view, leaving `room` (share of cover width) below it
        const c = cover.getBoundingClientRect(), shift = new DOMMatrix(getComputedStyle(ob).transform).m42;
        const over = el.getBoundingClientRect().bottom - shift - (c.bottom - c.width * room);
        ob.style.transform = `translateY(${Math.min(0, -over)}px)`;
      };
      const reset = () => {
        open[3].classList.add("on"); ex[3].classList.remove("on"); thu.classList.remove("in");
        val.innerHTML = fmt(9); from.classList.remove("edit"); check.classList.remove("on"); save.textContent = "Save";
      };
      ob.style.transition = "none"; ob.style.transform = ""; void ob.offsetWidth; ob.style.transition = "";
      reset();
      while (alive()) {
        await wait(1000);
        point(cover, open[3]); await wait(650); if (!alive()) return;
        await click(cover); open[3].classList.remove("on"); ex[3].classList.add("on"); thu.classList.add("in");
        await wait(600);
        pan(thu); await wait(950); if (!alive()) return;
        point(cover, up, .5, .5); await wait(600);
        from.classList.add("edit");
        for (let h = 10; h <= 12; h++) { if (!alive()) return; await click(cover); val.innerHTML = fmt(h); await wait(380); }
        await wait(300); from.classList.remove("edit");
        pan(save); await wait(950); if (!alive()) return;
        point(cover, check.querySelector(".ob__box"), .5, .6); await wait(600);
        await click(cover); check.classList.add("on");
        await wait(500);
        point(cover, save, .5, .6); await wait(600); if (!alive()) return;
        save.classList.add("press"); await click(cover); save.classList.remove("press"); save.textContent = "Saved ✓";
        await wait(1800); if (!alive()) return;
        ob.style.transform = "";                       // glide back to the top…
        point(cover, open[3], .5, 2.2);
        await wait(450); reset();                       // …and reset on the way
        await wait(600);
      }
    },
    async shelf(cover, alive) {
      const steps = [...cover.querySelectorAll("[data-s]")], tool = cover.querySelector(".sl__tool"), label = tool.querySelector("span:last-child"), add = cover.querySelector("[data-add]"), tap = cover.querySelector(".tap");
      const show = n => steps.filter(s => s.dataset.s == n).forEach(s => s.classList.add("in"));
      const msgs = cover.querySelector(".ph__msgs");
      const fit = () => {   // the phone runs off the card's bottom: scroll the chat so the button stays in view
        const c = cover.getBoundingClientRect(), now = new DOMMatrix(getComputedStyle(msgs).transform).m42;
        const over = add.getBoundingClientRect().bottom - now - (c.bottom - c.width * .05);
        msgs.style.transform = `translateY(${Math.min(0, -over)}px)`;
      };
      const touch = el => { const c = cover.getBoundingClientRect(), r = el.getBoundingClientRect(); tap.style.transform = `translate(${r.left - c.left + r.width * .5}px, ${r.top - c.top + r.height * .55}px)`; };
      while (alive()) {
        msgs.style.transform = ""; steps.forEach(s => s.classList.remove("in")); tool.classList.remove("done"); add.classList.remove("done"); add.textContent = "Add to Thursday"; label.textContent = "Reading your pantry"; tap.style.opacity = 0;
        await wait(700); show(1);
        await wait(900); show(2);
        await wait(1300); tool.classList.add("done"); label.textContent = "Checked your pantry · 24 items";
        await wait(500); show(3);
        await wait(500); show(4); fit();
        await wait(500); show(5);
        await wait(700); if (!alive()) return;
        touch(add); await wait(60); tap.style.opacity = 1; await wait(450);
        tap.classList.add("press"); await wait(150); tap.classList.remove("press");
        add.classList.add("done"); add.textContent = "✓ Added to Thursday";
        await wait(500); tap.style.opacity = 0;
        await wait(2600);
      }
    },
    async pb(cover, alive) {
      // The table → "+ Create automation" opens the panel → "Preview impact" flags a same-day clash →
      // pick the suggested fix and save → "Moved to Day 26" → Done, and the new automation lands in the table.
      const q = (sel) => cover.querySelector(sel);
      const add = q(".pbx-new"), peek = q(".pbx-peek"), box = q(".pbx"), fix = q("[data-fix]"), save = q("[data-save]"), label = save.querySelector("span:last-child"), done = q(".pbx__done span"), row = q(".pbx-added");
      const stage = (name) => { cover.classList.toggle("s-panel", name === "panel"); cover.classList.toggle("s-preview", name === "preview"); };
      const reset = () => { stage(""); box.classList.remove("saved"); fix.classList.remove("on"); save.classList.remove("busy"); label.textContent = "Save changes"; row.classList.remove("in", "settled"); };
      // data-frame="modal": the cover shows only the Preview impact modal, so skip the table and panel steps
      if (cover.dataset.frame === "modal") {
        stage("preview"); reset(); stage("preview");
        while (alive()) {
          await wait(900);
          point(cover, fix, .3, .55); await wait(650); if (!alive()) return;
          await click(cover); fix.classList.add("on"); await wait(600);
          point(cover, save, .5, .6); await wait(600); if (!alive()) return;
          save.classList.add("press"); await click(cover); save.classList.remove("press");
          save.classList.add("busy"); label.textContent = "Moving…";
          await wait(1100); if (!alive()) return;
          box.classList.add("saved"); await wait(500);
          point(cover, done, .5, .6); await wait(1000); if (!alive()) return;
          await click(cover); await wait(250);
          reset(); stage("preview");
        }
        return;
      }
      reset();
      while (alive()) {
        await wait(1000);
        point(cover, add, .5, .6); await wait(700); if (!alive()) return;
        add.classList.add("press"); await click(cover); add.classList.remove("press");
        stage("panel"); await wait(1200);
        point(cover, peek, .45, .6); await wait(700); if (!alive()) return;
        await click(cover); stage("preview"); await wait(1000);
        point(cover, fix, .3, .55); await wait(650); if (!alive()) return;
        await click(cover); fix.classList.add("on"); await wait(600);
        point(cover, save, .5, .6); await wait(600); if (!alive()) return;
        save.classList.add("press"); await click(cover); save.classList.remove("press");
        save.classList.add("busy"); label.textContent = "Moving…";
        await wait(1200); if (!alive()) return;
        box.classList.add("saved"); await wait(500);
        point(cover, done, .5, .6); await wait(1100); if (!alive()) return;
        await click(cover); stage(""); await wait(450);
        row.classList.add("in"); await wait(1400); row.classList.add("settled");
        await wait(1600); if (!alive()) return;
        reset(); await wait(500);
      }
    },
  };

  document.querySelectorAll("[data-loop]").forEach(cover => {
    const kind = cover.dataset.loop;
    if (still) {   // finished state, no motion
      if (kind === "onb") { const o = cover.querySelectorAll("[data-open] span"), e = cover.querySelectorAll("[data-ex] span"); o[3].classList.remove("on"); e[3].classList.add("on"); cover.querySelector("[data-thu]").classList.add("in"); cover.querySelector("[data-from] .ob__v").innerHTML = "12 : 00 <b>PM</b>"; cover.querySelector(".ob__check").classList.add("on");  const ob = cover.querySelector(".ob"), sv = cover.querySelector("[data-save]"), c = cover.getBoundingClientRect(); ob.style.transition = "none"; ob.style.transform = `translateY(${Math.min(0, -(sv.getBoundingClientRect().bottom - (c.bottom - c.width * .07)))}px)`; }
      if (kind === "pb") { cover.classList.add("s-preview"); cover.querySelector("[data-fix]").classList.add("on"); }
      if (kind === "shelf") { cover.querySelectorAll("[data-s]").forEach(s => s.classList.add("in")); cover.querySelector(".sl__tool").classList.add("done"); cover.querySelector(".sl__tool span:last-child").textContent = "Checked your pantry · 24 items";  const m = cover.querySelector(".ph__msgs"), b = cover.querySelector("[data-add]"), c = cover.getBoundingClientRect(); m.style.transform = `translateY(${Math.min(0, -(b.getBoundingClientRect().bottom - (c.bottom - c.width * .05)))}px)`; }
      return;
    }
    // One loop at a time: a running loop keeps going while the cover stays on screen,
    // stops when it leaves, and starts fresh when it comes back.
    let run = 0, active = 0, visible = false;
    const start = () => {
      const id = active = ++run;
      loops[kind](cover, () => visible && id === run).finally(() => { if (active === id) { active = 0; if (visible) start(); } });
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !active) start();
      else if (!visible) run++;
    }, { threshold: .2 }).observe(cover);
  });
})();
