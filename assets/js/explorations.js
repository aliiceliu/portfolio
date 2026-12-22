// Explorations: small things built with Claude (styles in assets/css/explorations.css).
//  - Every exploration lives in EXPLORATIONS below. Add one there and it shows up on Home and on Play.
//  - Any element with data-explorations gets the cards; data-limit="3" shows only the newest few (Home).
//  - A card opens a dialog: the live demo, then Tools / Overview / Key components, Challenge / Solution, key iterations,
//    and an Inspo masonry grid at the very bottom.
//    The demo's iframe only loads while the dialog is open, so WebGL never runs in the background.
//  - play.html#<id> opens that exploration directly, so one can be shared by link.
(() => {
  const ASAWA = "./assets/media/explorations/asawa/";
  const EXPLORATIONS = [
    {
      id: "filet-doorway",
      title: "Filet Crochet Doorway",
      summary: "A 3D filet crochet installation: a lace wall with an arched doorway, floating in the dark.",
      tools: ["Claude", "Three.js"],
      thumb: "./assets/media/explorations/filet-doorway-preview.jpg?v=3",
      preview: "./assets/media/explorations/filet-doorway-preview.mp4?v=3", // 3.5 s seamless loop past the doorway (cross-faded), rendered frame by frame from the demo
      recording: "./assets/media/explorations/filet-doorway-recording.mp4?v=1",
      recordingPoster: "./assets/media/explorations/filet-doorway-recording.jpg?v=1",
      demo: "./assets/explorations/filet-doorway/index.html?v=1",
      recordingOnly: true, // the live piece is heavy: the dialog always plays the recording, with a link to try it live
      demoLabel: "Interactive 3D wall of filet crochet lace with an arched doorway, floating in black.",
      // DRAFT copy for Alice to edit
      overview: "Filet crochet makes pictures from an **open mesh** with denser motifs worked into it. I wanted to turn a flat lace panel into a **space you could step into**.",
      challenge: "**How could flat lace feel like a space without losing its delicacy?**",
      solution: {
        intro: "I asked Claude to:",
        items: [
          ["Lift the motifs off the net", "so they stand slightly in front, like raised stitches"],
          ["Add a second wall through the arch", "faded by distance, so the doorway has depth"],
        ],
      },
      iterationsNote: "Each round moved the lace **from a flat drawing toward a space**.",
      iterationsLink: { label: "Try all 8 iterations", href: "https://claude.ai/artifact/SQKX7X7MHvBbZTVaDPxJXu" },
      // A few key steps out of the eight; the link above has them all.
      iterations: [
        { v: 1, label: "Early: a flat line drawing on black" },
        { v: 7, label: "The lace becomes a 3D wall with a doorway" },
        { v: 8, label: "Final: an immersive wall, with more lace through the arch" },
      ].map((x) => ({ ...x, src: `./assets/media/explorations/filet/iter-0${x.v}.jpg` })),
      inspoNote: "Photos belong to their original owners.",
      inspo: [
        { src: "inspo-03.jpg", w: 680, h: 445, alt: "A visitor stepping through the arched doorway of a large crocheted lace wall in a gallery, a lace slab floating beside it" },
        { src: "inspo-02.jpg", w: 480, h: 640, alt: "The crocheted lace wall seen edge-on, its arched doorway and open net in thick cream cord" },
        { src: "inspo-01.jpg", w: 1200, h: 900, alt: "A crocheted lace wall with an arched doorway and floral motifs, beside a floating lace slab" },
      ].map((img) => ({ ...img, src: "./assets/media/explorations/filet/" + img.src })),
    },
    {
      id: "asawa-weave",
      title: "Asawa Weave Sculpture Visualizer",
      summary: "An interactive 3D visualizer inspired by Ruth Asawa’s woven wire sculptures.", // the line on the card
      tools: ["Claude", "Three.js"],
      thumb: "./assets/media/explorations/asawa-weave-preview.jpg?v=3", // first frame of the preview, so nothing jumps when it starts
      preview: "./assets/media/explorations/asawa-weave-preview.mp4?v=3",  // 2.4 s loop (11.2–13.6 s of the recording), cropped to drop the corner button
      // Shown in the dialog instead of the live demo on phones and tablets, or whenever WebGL can't start
      recording: "./assets/media/explorations/asawa-weave-recording.mp4",
      recordingPoster: "./assets/media/explorations/asawa-weave-recording.jpg",
      demo: "./assets/explorations/asawa-weave/index.html?v=2",
      demoLabel: "Interactive 3D sculpture of nested, hanging white mesh forms. Move the cursor or drag to swing it.",
      // **double asterisks** mark the key words that render bold, for scanning. Keep it to one or two per section.
      overview: "Ruth Asawa was a Japanese American artist known for her **intricate wire sculptures**. I wanted to create a **reactive visualizer** inspired by their organic forms and delicate structures.",
      challenge: "**How could I make the sculpture feel three-dimensional without losing its lightness?**",
      // A sentence, then a short list: each item's label is bold
      solution: {
        intro: "I fed Claude images of:",
        items: [
          ["Ruth Asawa’s sculptures", "to understand their forms and shapes"],
          ["Mohair fabrics", "to understand their soft, halo-like texture"],
        ],
      },
      iterationsNote: "Each round **opened up the mesh** and added depth.",
      iterationsLink: { label: "Try all 7 iterations", href: "https://claude.ai/artifact/VmtCe4VFYBVDZvQCyyZeMD" },
      // A few key steps out of the seven; the link above has them all.
      iterations: [
        { v: 2, label: "Early: a dense, heavy curtain" },
        { v: 4, label: "Closer to Asawa’s form, still solid" },
        { v: 7, label: "Final: open, airy and layered" },
      ].map((x) => ({ ...x, src: `${ASAWA}iter-0${x.v}.jpg` })),
      inspoNote: "Photos belong to their original owners.",
      inspo: [
        { src: "inspo-07.jpg", w: 900, h: 1160, alt: "Ruth Asawa standing beside one of her tall hanging wire sculptures, black and white" },
        { src: "inspo-12.jpg", w: 296, h: 300, alt: "Ruth Asawa looking closely at a looped-wire sculpture she holds" },
        { src: "inspo-10.jpg", w: 447, h: 447, alt: "Gallery of Asawa’s hanging wire sculptures, with a visitor standing among them" },
        { src: "inspo-08.jpg", w: 900, h: 910, alt: "Asawa and her children at home, surrounded by her hanging wire sculptures" },
        { src: "inspo-11.jpg", w: 900, h: 674, alt: "Museum installation of Asawa’s tall hanging wire forms" },
        { src: "inspo-09.jpg", w: 900, h: 900, alt: "Ruth Asawa resting her head among her woven wire sculptures" },
        { src: "inspo-13.jpg", w: 900, h: 675, alt: "A large Asawa wire sculpture of nested, branching forms in a museum" },
        { src: "inspo-04.jpg", w: 900, h: 1125, alt: "White mohair knit with open ladder rows, on black" },
        { src: "inspo-06.jpg", w: 675, h: 1200, alt: "Sheer, web-like white mohair knit worn over a black top" },
        { src: "inspo-02.jpg", w: 900, h: 1600, alt: "Lamp glowing through a knitted shade with open, airy rows" },
        { src: "inspo-03.jpg", w: 900, h: 1600, alt: "Close-up of a white open-stitch knit" },
        { src: "inspo-14.jpg", w: 564, h: 705, alt: "Sheer gray mohair knit camisole" },
        { src: "inspo-05.jpg", w: 900, h: 1200, alt: "Gray mohair knit panel laid flat" },
        { src: "inspo-01.jpg", w: 570, h: 380, alt: "Pale blue mohair fingerless gloves" },
      ].map((img) => ({ ...img, src: ASAWA + img.src })),
      links: [{ label: "More about Ruth Asawa", href: "https://ruthasawa.com/" }],
    },
  ];

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const chips = (tools) => {
    const list = el("ul", "xp-chips");
    list.setAttribute("aria-label", "Tools");
    for (const tool of tools) list.append(el("li", "", tool));
    return list;
  };

  // Fills a node with text, turning **key words** into <strong>. Text only, never HTML.
  const rich = (node, text) => node.replaceChildren(
    ...text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? el("strong", "", part) : document.createTextNode(part))));

  // A drawn arrow, not the ↗ character, which phones show as a color emoji
  const ARROW = '<svg class="xp-arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const link = (x) => {
    const a = el("a", "", `${x.label} `);
    a.insertAdjacentHTML("beforeend", ARROW);
    Object.assign(a, { href: x.href, target: "_blank", rel: "noopener" });
    return a;
  };

  // Same folder markup as "Selected work" on Home (styles in home.css), so explorations match the case studies.
  // A real link to play.html#<id>: a plain click opens the dialog right here instead.
  function card(item) {
    const li = el("li");
    const a = el("a", "folder xp-card");
    a.href = `./play.html#${item.id}`;
    a.dataset.id = item.id;
    a.setAttribute("aria-haspopup", "dialog");
    const media = el("div", "folder__media");
    const img = el("img", "thumb");
    Object.assign(img, { src: item.thumb, alt: "", loading: "lazy", decoding: "async", width: 768, height: 432 });
    media.append(img);
    if (item.preview) {
      // Loaded only the first time it's about to play (see "Previews" below), never on page load
      const video = el("video", "xp-card__preview");
      Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "none" });
      video.dataset.src = item.preview;
      video.setAttribute("aria-hidden", "true");
      media.append(video);
    }
    const body = el("div", "folder__body");
    const tools = el("ul", "chips");
    tools.setAttribute("aria-label", "Tools");
    tools.append(...item.tools.map((t) => el("li", "", t)));
    const title = el("h3", "folder__title", item.title);
    title.dataset.meta = item.tools.join(" · "); // shown beside the title on Play's hover overlay (play.css)
    body.append(title, el("p", "folder__result", item.summary), tools);
    a.append(el("span", "folder__tab", item.date || ""), media, body); // no date: an empty tab keeps the folder shape
    li.append(a);
    return li;
  }

  // ---------- Cards ----------
  for (const host of document.querySelectorAll("[data-explorations]")) {
    const limit = Number(host.dataset.limit) || EXPLORATIONS.length;
    host.replaceChildren(...EXPLORATIONS.slice(0, limit).map(card));
  }
  // One card in a spot of its own, e.g. a tile on Play's board: <li data-exploration="asawa-weave">
  for (const spot of document.querySelectorAll("[data-exploration]")) {
    const item = EXPLORATIONS.find((x) => x.id === spot.dataset.exploration);
    if (!item) continue;
    spot.replaceChildren(...card(item).childNodes);
    if (spot.dataset.tab) spot.querySelector(".folder__tab").textContent = spot.dataset.tab; // e.g. "AI tinkering"
  }

  // ---------- Previews: a short muted loop, only while that card is on screen ----------
  //  - Plays on its own while the card is mostly on screen (one card at a time), on every device;
  //    no hover needed. Stops as soon as it scrolls away.
  //  - Never with reduced motion or when the browser asks to save data, and never while the tab is
  //    hidden or the dialog is open.
  const stopPreview = (video) => {
    if (!video) return;
    video.closest(".xp-card")?.classList.remove("is-previewing");
    if (!video.getAttribute("src")) return;
    video.pause();
    if (video.currentTime) video.currentTime = 0; // back to the poster frame
  };
  const stopAllPreviews = () => document.querySelectorAll(".xp-card__preview").forEach(stopPreview);
  const startPreview = (video) => {
    if (!video || document.hidden || dialog?.open) return;
    if (!video.src) { video.preload = "auto"; video.src = video.dataset.src; }
    // Wait until the whole clip can play without stalling, so the first loop never stutters
    if (video.readyState < 4) {
      if (!video.dataset.waiting) {
        video.dataset.waiting = "1";
        video.addEventListener("canplaythrough", () => { delete video.dataset.waiting; pickPreview(); }, { once: true });
      }
      return;
    }
    // Only show it if it's still meant to be playing once it starts (it may have been stopped meanwhile)
    video.play().then(() => { if (!video.paused) video.closest(".xp-card")?.classList.add("is-previewing"); }).catch(() => {});
  };
  const previews = [...document.querySelectorAll(".xp-card__preview")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let pickPreview = () => {}; // re-run when the dialog closes or the tab comes back
  if (previews.length && !reduceMotion && !navigator.connection?.saveData && "IntersectionObserver" in window) {
    const seen = new Map();
    pickPreview = () => {
      // Play only the most visible card, if it's at least 60% on screen
      let best = null, bestRatio = 0.6;
      for (const [video, ratio] of seen) if (ratio >= bestRatio) { best = video; bestRatio = ratio; }
      for (const video of previews) if (video !== best) stopPreview(video);
      if (best) startPreview(best);
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.querySelector(".xp-card__preview"), e.intersectionRatio);
      pickPreview();
    }, { threshold: [0, 0.6, 0.8, 1] });
    previews.forEach((video) => io.observe(video.closest(".xp-card")));
    document.addEventListener("visibilitychange", () => (document.hidden ? stopAllPreviews() : pickPreview()));
  }

  // ---------- Dialog ----------
  const dialog = el("dialog", "xp-dialog");
  dialog.setAttribute("aria-labelledby", "xp-title");
  dialog.innerHTML = `
    <button type="button" class="xp-dialog__close" aria-label="Close">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
    </button>
    <div class="xp-dialog__scroll">
      <div class="xp-dialog__demo">
        <iframe title="" allow="fullscreen"></iframe>
        <video class="xp-dialog__video" muted loop playsinline preload="none" hidden></video>
      </div>
      <div class="xp-dialog__head">
        <h2 class="xp-dialog__title" id="xp-title"></h2>
        <a class="xp-dialog__open" target="_blank" rel="noopener"></a>
      </div>
      <div class="xp-dialog__grid">
        <section><h3>Tools</h3><div data-slot="tools"></div></section>
        <section><h3>Overview</h3><p data-slot="overview"></p></section>
        <section data-slot="keyWrap"><h3 data-slot="keyTitle"></h3><p data-slot="keyComponents"></p></section>
      </div>
      <div class="xp-dialog__grid xp-dialog__grid--2">
        <section><h3>Challenge</h3><p data-slot="challenge"></p></section>
        <section><h3>Solution</h3><div data-slot="solution"></div></section>
      </div>
      <section class="xp-dialog__block" data-slot="iterWrap">
        <h3>Iterations</h3>
        <p class="xp-note"><span data-slot="iterNote"></span> <span data-slot="iterLink"></span></p>
        <ol class="xp-iters__list" data-slot="iterations"></ol>
      </section>
      <section class="xp-dialog__block xp-dialog__block--inspo" data-slot="inspoWrap">
        <h3>Inspo</h3>
        <p class="xp-note"><span data-slot="inspoNote"></span> <span data-slot="links"></span></p>
        <div class="xp-masonry" data-slot="inspo"></div>
      </section>
    </div>`;
  document.body.append(dialog);

  const frame = dialog.querySelector("iframe");
  const recording = dialog.querySelector(".xp-dialog__video");
  const openLink = dialog.querySelector(".xp-dialog__open");
  const scroller = dialog.querySelector(".xp-dialog__scroll");
  const slot = (name) => dialog.querySelector(`[data-slot="${name}"]`);
  // The demo pauses itself whenever it's scrolled out of the dialog's view, so reading the
  // Challenge, Solution and Inspo below it costs nothing. Told again on every load, in case it missed it.
  let demoVisible = true;
  const tellDemo = () => {
    frame.contentWindow?.postMessage({ type: "weave:visible", visible: demoVisible }, location.origin);
    // The recording follows the same rule: it only plays while it's on screen
    if (!recording.hidden && dialog.open) demoVisible ? recording.play().catch(() => {}) : recording.pause();
  };
  frame.addEventListener("load", tellDemo);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { demoVisible = entry.isIntersecting; tellDemo(); }, { root: scroller })
      .observe(dialog.querySelector(".xp-dialog__demo"));
  }
  // ---------- Live demo or recording ----------
  // The live WebGL demo is heavy, and many phones can't run it. Desktops with a mouse get it live;
  // phones and tablets get the screen recording plus a link to try the live one. If the live demo
  // can't start (no WebGL, the GPU drops it, or it hasn't drawn a frame within 8 s), the recording
  // takes over there too.
  const desktop = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasWebGL = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
  let current = null, readyTimer = 0;

  function showRecording() {
    clearTimeout(readyTimer);
    if (!current?.recording) return;
    frame.src = "about:blank";
    frame.hidden = true;
    recording.hidden = false;
    recording.poster = current.recordingPoster || "";
    if (recording.getAttribute("src") !== current.recording) recording.src = current.recording;
    openLink.innerHTML = `Try it live ${ARROW}`;
    if (demoVisible && dialog.open) recording.play().catch(() => {});
  }
  function showLive() {
    recording.hidden = true;
    frame.hidden = false;
    frame.src = current.demo;
    openLink.innerHTML = `Open full screen ${ARROW}`;
    clearTimeout(readyTimer);
    readyTimer = setTimeout(showRecording, 8000); // cleared when the demo says it's drawing
  }
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === "weave:ready") clearTimeout(readyTimer);
    // WebGL started but the piece takes a while to build (Filet draws its lace first): give it longer
    if (e.data.type === "weave:started") { clearTimeout(readyTimer); readyTimer = setTimeout(showRecording, 30000); }
    if (e.data.type === "weave:failed") showRecording();
  });

  const isExplorationsPage = /\/play(\.html)?$/.test(location.pathname);

  function open(id, { push = true } = {}) {
    const item = EXPLORATIONS.find((x) => x.id === id);
    if (!item) return;
    dialog.querySelector(".xp-dialog__title").textContent = item.title;
    current = item;
    frame.title = item.demoLabel;
    recording.setAttribute("aria-label", `Screen recording: ${item.demoLabel}`);
    openLink.href = item.demo;
    slot("tools").replaceChildren(chips(item.tools));
    rich(slot("overview"), item.overview);
    slot("keyWrap").hidden = !item.keyTitle; // optional
    slot("keyTitle").textContent = item.keyTitle || "";
    rich(slot("keyComponents"), item.keyComponents || "");
    rich(slot("challenge"), item.challenge);
    const sol = item.solution;
    if (typeof sol === "string") rich(slot("solution"), sol);
    else {
      const list = el("ul", "xp-list");
      list.append(...sol.items.map(([label, text]) => {
        const li = el("li");
        li.append(el("strong", "", label), document.createTextNode(`: ${text}`));
        return li;
      }));
      slot("solution").replaceChildren(el("p", "", sol.intro), list);
    }
    const iters = item.iterations || [];
    slot("iterWrap").hidden = !iters.length;
    rich(slot("iterNote"), item.iterationsNote || "");
    slot("iterLink").replaceChildren(...(item.iterationsLink ? [link(item.iterationsLink)] : []));
    slot("iterations").replaceChildren(...iters.map((x) => {
      const li = el("li");
      const img = el("img");
      Object.assign(img, { src: x.src, alt: `Iteration ${x.v}: ${x.label}`, width: 960, height: 600, loading: "lazy", decoding: "async" });
      const cap = el("span", "", x.label);
      cap.prepend(el("b", "", `v${x.v}`));
      li.append(img, cap);
      return li;
    }));
    const inspo = item.inspo || [];
    slot("inspoWrap").hidden = !inspo.length;
    rich(slot("inspoNote"), item.inspoNote || "");
    slot("links").replaceChildren(...(item.links || []).map(link));
    slot("inspo").replaceChildren(...inspo.map((x) => {
      const img = el("img");
      Object.assign(img, { src: x.src, alt: x.alt, width: x.w, height: x.h, loading: "lazy", decoding: "async" });
      return img;
    }));
    stopAllPreviews(); // the live demo takes over
    document.documentElement.classList.add("xp-locked");
    dialog.showModal();
    if (desktop && hasWebGL && !item.recordingOnly) showLive(); else showRecording();
    scroller.scrollTop = 0;
    if (push && isExplorationsPage) history.replaceState(null, "", `#${id}`);
  }

  function close() { if (dialog.open) dialog.close(); }

  dialog.addEventListener("close", () => {
    clearTimeout(readyTimer);
    frame.src = "about:blank"; // stops the demo's render loop
    recording.pause();
    recording.removeAttribute("src"); recording.load(); // and frees the video
    document.documentElement.classList.remove("xp-locked");
    if (isExplorationsPage && location.hash) history.replaceState(null, "", location.pathname + location.search);
    pickPreview(); // the card's preview picks up again if it's still on screen
  });
  dialog.querySelector(".xp-dialog__close").addEventListener("click", close);
  // A click on the dimmed backdrop (the dialog element itself, outside its content) closes it.
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.(".xp-card[data-id]");
    // Let cmd/ctrl/shift-click open the link in a new tab as usual
    if (!trigger || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    open(trigger.dataset.id);
  });

  if (isExplorationsPage && location.hash) open(decodeURIComponent(location.hash.slice(1)), { push: false });
})();
