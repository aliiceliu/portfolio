// Site-wide "modern" look: fonts on every page; grain on the case studies. On by default:
//   ?preview=0 shows the old look (remembered for this browser tab), ?preview=1 turns the new look back on.
// Shares the switch with case-study-modern.js, so one ?preview=0 covers every page.
// While on: <html> gets the class cs-modern (styled by assets/css/site-modern.css), the grain layer
// is added, and any text still rendering in Poppins or Playfair gets
// data-site-font so the stylesheet can switch it to Switzer.
(() => {
  const KEY = "cs-modern-preview";
  const params = new URLSearchParams(location.search);
  try {
    if (params.get("preview") === "0") sessionStorage.setItem(KEY, "0");
    if (params.get("preview") === "1") sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the URL parameter still works for this page view.
  }
  let on = params.get("preview") !== "0";
  try { on = on && sessionStorage.getItem(KEY) !== "0"; } catch {}
  if (!on) return;
  document.documentElement.classList.add("cs-modern");

  const OLD_FONT = /^\s*["']?(Poppins|Playfair Display)/i;

  // Text set in Poppins/Playfair by something the stylesheet can't see (the site's own scripts
  // and stylesheets): mark it so site-modern.css can switch it.
  // The first pass checks the whole page; after that only what was just added, so a small change
  // (a note typing, the cat moving) doesn't make the browser re-read the style of every element.
  function mark(el) {
    if (!el.hasAttribute("data-site-font") && OLD_FONT.test(getComputedStyle(el).fontFamily)) el.setAttribute("data-site-font", "");
  }
  function sweep(root = document.body) {
    if (root !== document.body) mark(root);
    for (const el of root.querySelectorAll("*:not([data-site-font])")) mark(el);
  }

  // The grain belongs to the case studies only; the font change is site-wide.
  const CASE_STUDY = /\/(urban-design-system|playbooks|questionnaire|respulse)(\.html)?$/;

  // The grain only. The bottom blur band was taken out: a blur over the page has to be redrawn on
  // every frame while scrolling, and it made the case studies noticeably less smooth.
  function addLayers() {
    if (!CASE_STUDY.test(location.pathname)) return;
    if (document.querySelector(".site-grain")) return;
    const grain = document.createElement("div");
    grain.className = "site-grain";
    grain.setAttribute("aria-hidden", "true");
    document.body.append(grain);
  }

  let queued = false;
  let added = new Set();
  const run = () => {
    queued = false;
    const roots = added;
    added = new Set();
    for (const el of roots) if (el.isConnected) sweep(el);
  };
  const observer = new MutationObserver((records) => {
    for (const record of records) for (const node of record.addedNodes) {
      const el = node.nodeType === 1 ? node : node.parentElement; // new text: check the element holding it
      if (el) added.add(el);
    }
    if (added.size && !queued) { queued = true; setTimeout(run, 150); }
  });
  const start = () => {
    addLayers();
    sweep();
    observer.observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
