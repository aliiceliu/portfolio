// Microinteractions in the "maker's scrapbook" spirit (styles in assets/css/delight.css):
//  - the pencil cursor on paper props is pure CSS.
//  - Smiskis: on desktop, hovering a sticky note on the About page swaps the pointer for a Smiski.
(() => {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  // The site uses the system cursor. An older cached copy of Framer's runtime may still switch on its
  // custom-cursor mode, which hides the real cursor via this class; keep it off.
  // (Only touch the class when it's present: classList.remove always rewrites the attribute,
  // which would retrigger the observer forever.)
  const keepSystemCursor = () => {
    if (document.body.classList.contains("framer-cursor-none")) document.body.classList.remove("framer-cursor-none");
  };
  keepSystemCursor();
  new MutationObserver(keepSystemCursor).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  // ---------- Smiskis on the About cards ----------
  // Each sticky note on the About page has its own Smiski that replaces the pointer while hovering it.
  const smiskis = [
    { card: ".framer-fcQlC .framer-3slkwa", src: "./assets/media/6XyhtEblYP6bF6Zqf3TbesozaI.png", size: 87 }, // Why Design: thinking
    { card: ".framer-fcQlC .framer-1ps5ot5", src: "./assets/media/fXylVfAdIcGJaHuhE8Mr1Exyo7s.png", size: 119 }, // Work: laptop
    { card: ".framer-fcQlC .framer-1lkq3pr", src: "./assets/media/ffgb4NepLR7xxUdDwjatG4hBhFo.png", size: 112 }, // Out-of-Office
    { card: ".framer-fcQlC .framer-1759w0l", src: "./assets/media/62Q6ieNGx8R3apfTdqrvkglWs0.png", size: 127 }, // Education: presenting
  ];
  const smiskiCards = smiskis.map(({ card }) => card).join(", ");
  const forcedColors = window.matchMedia("(forced-colors: active)");
  let smiski = null;
  let activeSmiski = null;

  function showSmiski(entry, x, y) {
    if (!smiski?.isConnected) {
      smiski = document.createElement("img");
      smiski.className = "smiski-cursor";
      smiski.alt = "";
      smiski.setAttribute("aria-hidden", "true");
      smiski.draggable = false;
      document.body.append(smiski);
    }
    if (entry !== activeSmiski) {
      activeSmiski = entry;
      smiski.src = entry.src;
      smiski.style.width = `${entry.size}px`;
    }
    smiski.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    smiski.classList.add("is-visible");
    document.documentElement.classList.add("smiski-hover");
  }

  function hideSmiski() {
    smiski?.classList.remove("is-visible");
    document.documentElement.classList.remove("smiski-hover");
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !finePointer.matches || forcedColors.matches) return hideSmiski();
    const card = event.target instanceof Element && event.target.closest(smiskiCards);
    const entry = card && smiskis.find(({ card: selector }) => card.matches(selector));
    if (entry) showSmiski(entry, event.clientX, event.clientY);
    else hideSmiski();
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", hideSmiski);
  window.addEventListener("blur", hideSmiski);
  // Load the drawings before the first hover so they don't pop in late.
  if (document.querySelector(".framer-fcQlC") || location.pathname.includes("about")) {
    for (const { src } of smiskis) new Image().src = src;
  }
})();
