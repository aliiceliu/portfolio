// Case-study "modern" type (Rhythm-style scale in Switzer). On by default:
//   ?preview=0 shows the old look (remembered for this browser tab), ?preview=1 turns it back on.
// While on, <html> gets the class cs-modern and every Framer text block gets data-cs-role
// (title, eyebrow, sub, body, num, stat, caption, small), read from the font and size Framer
// gave it. assets/css/case-study-modern.css styles those roles. Framer re-renders text when the
// breakpoint changes, so new text is tagged as it appears.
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

  // Font selectors Framer stores as base64 "FS;Poppins-regular", "GF;Playfair Display-700", ...
  const decode = (v) => { try { return atob(v.trim().replace(/^["']|["']$/g, "")); } catch { return ""; } };
  const NUMERIC = /^[\s\d—–%.,+→x:\/-]+[kKmM]?\+?$/;   // also "1k", "15+"

  function role(el) {
    const cs = getComputedStyle(el);
    const font = decode(cs.getPropertyValue("--font-selector")) || cs.fontFamily;
    const size = parseFloat(cs.getPropertyValue("--framer-font-size")) || parseFloat(cs.fontSize);
    const text = el.textContent.trim();
    if (!text) return null;
    const playfair = /Playfair/i.test(font);
    if (NUMERIC.test(text)) return size >= 20 && /\d/.test(text) ? "stat" : "num";
    if (playfair) return size >= 20 ? "title" : size <= 14 ? "eyebrow" : "sub";
    if (/Poppins/i.test(font)) {
      if (/italic/i.test(font)) return "caption";
      const bold = /semibold|bold|medium|500|600|700/i.test(font);
      if (bold && size >= 17) return "sub";
      if (size <= 13) return "small";
      return bold ? "sub" : "body";
    }
    return null;
  }

  function tag(root) {
    // Urban Design System, Questionnaire, ResPulse
    const page = document.querySelector(".framer-Jaj3L, .framer-mu8mU, .framer-7AIo1");
    if (!page) return;
    // Only the case-study sections (direct children with an id), not the nav or the
    // Next project footer (its id differs per page).
    const blocks = page.querySelectorAll(
      ":scope > div[id]:not(#uds-where-are-we-now-1, #questionnaire-reflections-2, .framer-7AIo1 > #questionnaire-reflections-1) :is(p, h1, h2, h3, h4, h5, h6).framer-text:not([data-cs-role])");
    for (const el of blocks) {
      if (el.closest(".cs-acc__summary, .cs-next")) continue;
      const r = role(el);
      if (r) el.dataset.csRole = r;
    }
  }

  let queued = false;
  const run = () => { queued = false; tag(); };
  const observer = new MutationObserver(() => {
    if (!queued) { queued = true; requestAnimationFrame(run); }
  });
  const start = () => { tag(); observer.observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* UDS token anatomy animation: play it slower so each part of the token name can be read.
   Framer's video component has no speed setting, so set playbackRate whenever it (re)starts. */
(function () {
  const SLOW = { "OA2tWJJu5u7Cfzg5IgWi9bGTmN4.mp4": 0.6, "MLWPbW1dUQawJLhhun3dBwpgJak.mp4": 0.6, "uds-old-create-trigger.mp4": 0.5 };
  const rateFor = (v) => SLOW[(v.currentSrc || v.src || "").split("/").pop().split("?")[0]];
  const apply = (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement)) return;
    const r = rateFor(v);
    if (r && v.playbackRate !== r) { v.defaultPlaybackRate = r; v.playbackRate = r; }
  };
  ["loadedmetadata", "play", "playing", "ratechange"].forEach((t) => document.addEventListener(t, apply, true));
})();
