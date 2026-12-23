// Password screen on the protected case studies, styles in assets/css/password-screen.css.
// Framer draws the screen (inline styles, no class names). When it appears, this labels its parts,
// hides Framer's lock character, title and sticky note, and adds Home-style ones in their place
// (React doesn't own the added nodes, so its re-renders leave them alone).
// It also drops the empty nav marker Home uses, so site-navigation.js shows the dock here too,
// and takes it away again once the page unlocks.
(() => {
  const NOTE = "If you're a recruiter, refer to the password on my resume. Otherwise, get in touch.";
  // the smiling lock, drawn quietly: thin strokes, closed happy eyes, a small smile, a faint blush
  const LOCK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><rect x="5" y="10.5" width="14" height="10.5" rx="2.6"/><path d="M8.6 14.6q.9-1 1.8 0M13.6 14.6q.9-1 1.8 0"/><path d="M10.4 17.1q1.6 1.2 3.2 0"/><circle class="pp-blush" cx="7.9" cy="16.5" r="1.25" stroke="none"/><circle class="pp-blush" cx="16.1" cy="16.5" r="1.25" stroke="none"/></svg>';
  let marker = null;

  const dress = (input) => {
    const main = input.closest("main");
    if (!main || main.classList.contains("pp-main")) return;
    const form = input.closest("form");
    main.classList.add("pp-main");
    main.parentElement.classList.add("pp-page");
    form.classList.add("pp-form");
    form.querySelector('button[type="button"]')?.classList.add("pp-eye");
    form.querySelector('button[type="submit"]')?.classList.add("pp-go");
    for (const el of main.children) {
      if (el === form) continue;
      if (el.querySelector?.('a[href*="index.html"]')) el.classList.add("pp-actions");
      else el.classList.add("pp-x"); // Framer's lock character, title and note
    }
    const head = document.createElement("div");
    head.className = "pp-head";
    head.innerHTML = `<p class="pp-note"></p><span class="pp-ring" aria-hidden="true"><span class="pp-ring__in">${LOCK}</span></span><h1 class="pp-title">This case study is <span>password-protected</span></h1>`;
    head.querySelector(".pp-note").textContent = NOTE;
    main.insertBefore(head, form);
  };

  const sync = () => {
    const input = document.getElementById("password-input");
    if (input) {
      dress(input);
      if (!marker) {
        marker = document.createElement("div");
        marker.setAttribute("data-site-nav-source", "");
        marker.hidden = true;
        document.body.append(marker);
      }
    } else if (marker) {
      marker.remove(); // unlocked: the case study's own header takes over
      marker = null;
    }
  };

  new MutationObserver(sync).observe(document.documentElement, { childList: true, subtree: true });
  sync();
})();
