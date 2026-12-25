// Site-wide "modern" look: fonts on every page; bottom blur and grain on the case studies. On by default:
//   ?preview=0 shows the old look (remembered for this browser tab), ?preview=1 turns the new look back on.
// Shares the switch with case-study-modern.js, so one ?preview=0 covers every page.
// While on: <html> gets the class cs-modern (styled by assets/css/site-modern.css), the blur band
// and grain layer are added, and any text still rendering in Poppins or Playfair gets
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
  function sweep() {
    for (const el of document.body.querySelectorAll("*:not([data-site-font])")) {
      if (OLD_FONT.test(getComputedStyle(el).fontFamily)) el.setAttribute("data-site-font", "");
    }
  }

  // Blur and grain belong to the case studies only; the font change is site-wide.
  const CASE_STUDY = /\/(urban-design-system|playbooks|questionnaire|respulse)(\.html)?$/;

  function addLayers() {
    if (!CASE_STUDY.test(location.pathname)) return;
    if (document.querySelector(".site-blur")) return;
    const blur = document.createElement("div");
    blur.className = "site-blur";
    blur.setAttribute("aria-hidden", "true");
    blur.innerHTML = "<i></i><i></i><i></i><i></i>";
    const grain = document.createElement("div");
    grain.className = "site-grain";
    grain.setAttribute("aria-hidden", "true");
    document.body.append(blur, grain);

    // Hide the band once the page can't scroll any further, so the footer isn't left blurred.
    const update = () => {
      const end = document.documentElement.scrollHeight - innerHeight - 4;
      blur.classList.toggle("is-at-end", scrollY >= end);
    };
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  }

  let queued = false;
  const run = () => { queued = false; sweep(); };
  const observer = new MutationObserver(() => {
    if (!queued) { queued = true; setTimeout(run, 150); }
  });
  const start = () => {
    addLayers();
    sweep();
    observer.observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
