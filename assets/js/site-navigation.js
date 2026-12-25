(() => {
  const localRoutes = new Map([
    ["/", "./index.html"],
    ["/index", "./index.html"],
    ["/index.html", "./index.html"],
    ["/about", "./about.html"],
    ["/about.html", "./about.html"],
    ["/explorations", "./play.html"],
    ["/explorations.html", "./play.html"],
    ["/play", "./play.html"],
    ["/play.html", "./play.html"],
    ["/respulse", "./respulse.html"],
    ["/respulse.html", "./respulse.html"],
    ["/questionnaire", "./questionnaire.html"],
    ["/questionnaire.html", "./questionnaire.html"],
    ["/urban-design-system", "./urban-design-system.html"],
    ["/urban-design-system.html", "./urban-design-system.html"],
  ]);

  // The site may be served from a subfolder (e.g. GitHub Pages project sites); this script lives at <root>/assets/js/.
  const siteRootPath = new URL("../../", document.currentScript?.src || location.href).pathname;

  let scanScheduled = false;
  let localHeader = null;
  let sourceHeader = null;
  let sourceSignature = "";
  let floatingToggle = null;
  let siteFooter = null;
  let siteNext = null;

  // Case studies in the order of the cards on the home page (Shelf Life, the fourth, isn't live yet).
  const projects = [
    { path: "urban-design-system", href: "./urban-design-system.html" },
    { path: "playbooks", href: "./playbooks.html" },
    { path: "questionnaire", href: "./questionnaire.html" },
    // Off the home page: still reachable by its own link and links back to Onboarding, but no page links forward to it.
    { path: "respulse", href: "./respulse.html", draft: true },
  ];

  // The site's pages, in the dock at the bottom of every page, each with a thin line icon (24px grid).
  const navItems = [
    // Briefcase: the lid (with its handle) tips open on hover.
    ["Work", "./index.html", '<g class="i-lid"><path d="M3 12.5V9.5A2.5 2.5 0 0 1 5.5 7h13A2.5 2.5 0 0 1 21 9.5v3Z"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7"/></g><path d="M3 12.5h18v5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z"/><path class="i-clasp" d="M10.5 12.5V14h3v-1.5"/>'],
    // Sparkles: the big one twinkles, the small one pops.
    ["Play", "./play.html", '<path class="i-spark" d="M11 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5Z"/><path class="i-spark-sm" d="M18 15.5c.25 1.6.9 2.25 2.5 2.5-1.6.25-2.25.9-2.5 2.5-.25-1.6-.9-2.25-2.5-2.5 1.6-.25 2.25-.9 2.5-2.5Z"/>'],
    // Smiley: tilts its head and winks.
    ["About", "./about.html", '<g class="i-face"><circle cx="12" cy="12" r="8.5"/><path d="M9.2 10v.6"/><path class="i-wink" d="M14.8 10v.6"/><path d="M8.8 14.2a4 4 0 0 0 6.4 0"/></g>'],
    // Document: the page lifts and its lines write themselves in.
    ["Resume", "./assets/Resume_Alice_Liu.pdf", '<g class="i-page"><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8Z"/><path d="M14 3.5V8h4.5"/><path class="i-line" d="M9 12.5h6"/><path class="i-line i-line--2" d="M9 16h4"/></g>'],
  ];
  const caseStudies = /\/(respulse|questionnaire|urban-design-system|playbooks)(\.html)?$/;
  const footerLinks = [
    ["LinkedIn", "https://www.linkedin.com/in/alice-liu-a5249322b/"],
    ["Email", "mailto:2003.liu.alice@gmail.com"],
  ];

  // One dock button: the icon, with its name in a label that shows on hover or focus.
  function navLink([label, href, icon]) {
    const link = document.createElement("a");
    link.className = "site-dock__item";
    link.href = href;
    link.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icon}</svg><span class="site-dock__label">${label}</span>`;
    if (href.endsWith(".pdf")) {
      link.target = "_blank";
      link.rel = "noopener";
    } else {
      // Work stays current on the case studies too.
      const here = new URL(href, location.href).pathname === location.pathname
        || (label === "Work" && caseStudies.test(location.pathname));
      if (here) link.setAttribute("aria-current", "page");
    }
    return link;
  }

  // The footer goes after Framer's page (#main), on every page that has the site nav.
  function syncFooter() {
    const main = document.getElementById("main");
    const wanted = Boolean(main && localHeader?.isConnected);
    if (!wanted) {
      siteFooter?.remove();
      siteFooter = null;
      return;
    }
    const anchor = siteNext?.isConnected ? siteNext : main;
    if (siteFooter?.isConnected && siteFooter.previousElementSibling === anchor) return;
    if (!siteFooter) {
      siteFooter = document.createElement("footer");
      siteFooter.className = "site-footer";
      const inner = document.createElement("div");
      inner.className = "site-footer__inner";
      const hand = document.createElement("p");
      hand.className = "site-footer__hand";
      hand.textContent = "have a wonderful day ᵔ•ᴗ•ᵔ";
      const list = document.createElement("ul");
      list.className = "site-footer__links";
      list.setAttribute("aria-label", "Find me elsewhere");
      for (const [label, href] of footerLinks) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = href;
        link.innerHTML = `${label} <svg class="site-footer__arrow" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3 9 9 3M4 3h5v5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        if (href.startsWith("http")) {
          link.target = "_blank";
          link.rel = "noopener";
        }
        item.append(link);
        list.append(item);
      }
      inner.append(hand, list);
      siteFooter.append(inner);
    }
    anchor.after(siteFooter);
  }

  // Case studies end with a simple row: "Previous project" on the left ("Back to home" on the first
  // one) and "Next project" on the right ("Back to home" on the last live one), in the order of the
  // home page's folders. Framer's own Next/Previous Project block (old order) is hidden.
  function hideFramerProjectCards() {
    for (const label of document.querySelectorAll("p, h2, h3")) {
      if (!/^(next|previous) project$/i.test(label.textContent.trim())) continue;
      let block = label.closest("a[href], [data-nested-link]");
      if (!block) {
        block = label.parentElement;
        for (let i = 0; i < 4 && block && !block.querySelector("video"); i += 1) block = block.parentElement;
      }
      // Climb through wrappers that hold nothing else, so their spacing goes too.
      let section = block?.parentElement;
      while (section?.parentElement && section.parentElement.id !== "main"
        && section.parentElement.childElementCount === 1 && section.parentElement.parentElement?.id !== "main") {
        section = section.parentElement;
      }
      if (section && section.id !== "main" && !section.hasAttribute("data-project-nav-replaced")) {
        section.setAttribute("data-project-nav-replaced", "true");
        // The section above drew a line to set the old block apart; the row below has its own.
        // It may sit a few wrappers down, on the last block of the section above.
        for (let above = section.previousElementSibling, depth = 0; above && depth < 4; above = above.lastElementChild, depth += 1) {
          if (getComputedStyle(above).getPropertyValue("--border-bottom-width").trim() === "1px") {
            above.style.setProperty("--border-bottom-width", "0px", "important");
            break;
          }
        }
      }
    }
  }

  function pagerLink(label, href, side) {
    const link = document.createElement("a");
    link.className = `site-pager__link site-pager__link--${side}`;
    link.href = href;
    link.textContent = label;
    return link;
  }

  function syncNextProject() {
    const main = document.getElementById("main");
    const index = projects.findIndex(({ path }) => location.pathname.includes(path));
    const wanted = Boolean(main && index >= 0 && localHeader?.isConnected);
    if (!wanted) {
      siteNext?.remove();
      siteNext = null;
      return;
    }
    hideFramerProjectCards();
    if (siteNext?.isConnected && siteNext.previousElementSibling === main) return;
    if (!siteNext) {
      const previous = projects[index - 1];
      const following = projects.slice(index + 1).find((project) => !project.draft);
      siteNext = document.createElement("nav");
      siteNext.className = "site-pager";
      siteNext.setAttribute("aria-label", "More projects");
      const row = document.createElement("div");
      row.className = "site-pager__inner";
      row.append(
        previous ? pagerLink("Previous project", previous.href, "prev") : pagerLink("Back to home", "./index.html", "prev"),
        following ? pagerLink("Next project", following.href, "next") : pagerLink("Back to home", "./index.html", "next"),
      );
      siteNext.append(row);
    }
    main.after(siteNext);
  }

  function createThemeToggle(className) {
    return window.siteTheme?.createToggle(className) ?? null;
  }

  // Pages without the site nav (the password screens) still need a way to switch themes.
  function syncFloatingToggle() {
    const hasNav = Boolean(localHeader?.isConnected);
    if (hasNav && floatingToggle) {
      floatingToggle.remove();
      floatingToggle = null;
    } else if (!hasNav && !floatingToggle?.isConnected) {
      addStyles();
      floatingToggle = createThemeToggle("theme-toggle-floating");
      if (floatingToggle) document.body.append(floatingToggle);
    }
  }

  // The cat chatbot is fixed to the bottom corner. Reserve that much room at the end of the page so
  // scrolling to the bottom always leaves the last content (the footer notes) above the cat.
  let observedCat = null;
  const catResizeObserver = new ResizeObserver(() => syncCatClearance());
  function syncCatClearance() {
    const cat = document.querySelector(".mc-root:not(.static) .mc-cat");
    // "Shrink" in the chat resizes the cat without adding or removing elements.
    if (cat !== observedCat) {
      if (observedCat) catResizeObserver.unobserve(observedCat);
      if (cat) catResizeObserver.observe(cat);
      observedCat = cat;
    }
    const clearance = cat ? Math.ceil(cat.offsetHeight + parseFloat(getComputedStyle(cat.parentElement).bottom) + 16) : 0;
    const value = `${clearance}px`;
    if (document.documentElement.style.getPropertyValue("--cat-clearance") !== value) {
      document.documentElement.style.setProperty("--cat-clearance", value);
    }
  }

  function addStyles() {
    if (document.getElementById("site-local-navigation-styles")) return;

    const style = document.createElement("style");
    style.id = "site-local-navigation-styles";
    style.textContent = `
      nav.framer-xMBmL[data-local-header-replaced="true"] { display: none !important; }
      .theme-toggle.theme-toggle-floating {
        position: fixed;
        z-index: 2147483601;
        top: 12px;
        right: 12px;
      }
      .mc-root:not(.static) {
        bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important;
      }
      #main { padding-bottom: var(--cat-clearance, 0px); }
    `;
    document.head.append(style);
  }

  function localHref(href) {
    if (!href || href.startsWith("#") || /^(?:https?:|mailto:|tel:|javascript:)/i.test(href)) return null;

    let url;
    try {
      url = new URL(href, location.href);
    } catch {
      return null;
    }

    if (url.origin !== location.origin) return null;
    // Framer emits root-absolute routes like "/about"; also accept paths under the site folder.
    const path = url.pathname.startsWith(siteRootPath) ? `/${url.pathname.slice(siteRootPath.length)}` : url.pathname;
    const destination = localRoutes.get(path);
    if (!destination) return null;

    const destinationPath = new URL(destination, location.href).pathname;
    if (url.hash && destinationPath === location.pathname) return url.hash;
    return `${destination}${url.search}${url.hash}`;
  }

  // Framer pages carry their own nav (which ours replaces); hand-built pages (Home) mark the spot with
  // an empty <div data-site-nav-source>.
  function getSourceHeader() {
    return document.querySelector("nav.framer-xMBmL:not([data-site-local-header]), [data-site-nav-source]");
  }

  function headerSignature(header) {
    const links = [...header.querySelectorAll("a")]
      .map((link) => `${link.innerText.trim()}=${link.getAttribute("href")}`)
      .join("|");
    return `${header.className}|${header.innerText.trim()}|${links}`;
  }

  function mountLocalHeader(source) {
    addStyles();

    const nav = document.createElement("nav");
    nav.className = "site-dock";
    nav.setAttribute("data-site-local-header", "true");
    nav.setAttribute("aria-label", "Site navigation");
    const links = document.createElement("ul");
    links.className = "site-dock__links";
    for (const item of navItems) {
      const li = document.createElement("li");
      li.append(navLink(item));
      links.append(li);
    }
    const divider = document.createElement("span");
    divider.className = "site-dock__divider";
    divider.setAttribute("aria-hidden", "true");
    nav.append(links, divider);
    const toggle = createThemeToggle();
    if (toggle) {
      const label = document.createElement("span");
      label.className = "site-dock__label";
      label.setAttribute("aria-hidden", "true"); // the button already has its own name
      label.textContent = "Light / dark";
      toggle.append(label);
      nav.append(toggle);
    }

    source.setAttribute("data-local-header-replaced", "true");
    // Outside Framer's page, so its re-renders never touch it. The spacer keeps a little room at the top.
    if (!document.querySelector(".site-top-space")) {
      const space = document.createElement("div");
      space.className = "site-top-space";
      space.setAttribute("aria-hidden", "true");
      document.body.prepend(space);
    }
    document.body.prepend(nav);
    localHeader = nav;
    sourceHeader = source;
    sourceSignature = headerSignature(source);
  }

  function syncHeader() {
    const source = getSourceHeader();
    if (!source) {
      if (localHeader && !localHeader.isConnected) {
        localHeader = null;
        sourceHeader = null;
        sourceSignature = "";
      }
      return;
    }

    const signature = headerSignature(source);
    if (localHeader?.isConnected && source === sourceHeader && signature === sourceSignature) {
      normalizeLocalLinks();
      return;
    }

    localHeader?.remove();
    source.removeAttribute("data-local-header-replaced");
    mountLocalHeader(source);
    normalizeLocalLinks();
  }

  function normalizeLocalLinks() {
    for (const link of document.querySelectorAll("a[href], [data-nested-link][href]")) {
      const destination = localHref(link.getAttribute("href"));
      if (destination && destination !== link.getAttribute("href")) link.setAttribute("href", destination);
    }
  }

  function handleLocalNavigation(event) {
    const link = event.target.closest?.("a[href], [data-nested-link][href]");
    if (!link) return;
    // Links that open a pop-up on this page (e.g. an exploration card on Home) are handled by their own
    // script; it falls back to the link itself for cmd/ctrl-clicks.
    if (link.matches('[aria-haspopup="dialog"]')) return;

    const destination = localHref(link.getAttribute("href"));
    if (!destination) return;

    // This capture listener stops propagation, so other click handlers never see local links.
    event.preventDefault();
    event.stopImmediatePropagation();
    location.assign(new URL(destination, location.href).href);
  }

  // "↑ Back to top" buttons. Framer exported them as different things per page (a link that reloads
  // Home, section-anchor jumps on the case studies), so every one is handled here the same way:
  // one smooth scroll to the very top, without touching the URL.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let backToTopFrame = 0;

  function findBackToTop(target) {
    // Every Framer "Back to top" button is a layer with this name.
    const named = target.closest?.('[data-framer-name="back to top asset"]');
    if (named) return named;
    // Fallback for buttons added later. The case studies' Next Project card is a link that also wraps
    // the Back to top button, so a link only counts when it holds nothing but the label.
    const control = target.closest?.("a[href], button, [data-nested-link]");
    if (control && !control.querySelector("img, video, picture, svg, [data-framer-background-image-wrapper]")
      && /^\W*back to top\W*$/i.test(control.textContent.trim())) return control;
    return null;
  }

  function stopBackToTop() {
    cancelAnimationFrame(backToTopFrame);
    backToTopFrame = 0;
    for (const type of ["wheel", "touchstart", "keydown"]) window.removeEventListener(type, stopBackToTop);
  }

  function scrollToTop() {
    stopBackToTop();
    if (reduceMotion.matches) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const startY = window.scrollY;
    // Long pages take a little longer, but never more than a second.
    const duration = Math.min(1000, Math.max(450, startY / 8));
    const startTime = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    // The visitor can take over by scrolling or pressing a key.
    for (const type of ["wheel", "touchstart", "keydown"]) window.addEventListener(type, stopBackToTop, { passive: true });
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Aims at 0 rather than a section, so images loading mid-scroll can't leave it short of the top.
      window.scrollTo({ top: startY * (1 - ease(progress)), behavior: "instant" });
      if (progress < 1) backToTopFrame = requestAnimationFrame(step);
      else stopBackToTop();
    };
    backToTopFrame = requestAnimationFrame(step);
  }

  function handleBackToTop(event) {
    if (!(event.target instanceof Element) || event.target.closest(".mc-root")) return;
    if (!findBackToTop(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    scrollToTop();
  }

  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    window.setTimeout(() => {
      scanScheduled = false;
      syncHeader();
      syncFloatingToggle();
      syncNextProject();
      syncFooter();
      syncCatClearance();
      schedulePageEnd();
    }, 0);
  }

  // At the very end of a page:
  //  - the case-study section menu (fixed on the left) fades out once the Previous/Next row is on
  //    screen, so it doesn't run over the row and footer;
  //  - the cat ducks out of the way while it (or its bubble) would cover the footer's text (not
  //    while its chat is open), and comes back as soon as the visitor scrolls up a little.
  let endFrame = 0;
  function syncPageEnd() {
    endFrame = 0;
    const root = document.documentElement;
    const pager = document.querySelector(".site-pager");
    const atEnd = Boolean(pager && pager.getBoundingClientRect().top < window.innerHeight - 24);
    root.classList.toggle("site-at-end", atEnd);
    if (atEnd && localHeader?.dataset.hidden === "true") localHeader.dataset.hidden = "false"; // the dock comes back at the end

    // The cat and any bubble it's showing, against the footer's sign-off and links.
    const catParts = [...document.querySelectorAll(".mc-root:not(.static) :is(.mc-cat, .mc-bubble)")];
    const footerParts = [...document.querySelectorAll(".site-footer__hand, .site-footer__links")];
    let tuck = false;
    if (catParts.length && footerParts.length && !document.querySelector(".mc-root .mc-panel")) {
      // The cat's spot is fixed, so compare against where it sits when shown (ignore the tuck offset).
      const shift = root.classList.contains("site-cat-tucked") ? 24 : 0;
      tuck = catParts.some((part) => {
        const c = part.getBoundingClientRect();
        if (!c.width) return false;
        return footerParts.some((item) => {
          const l = item.getBoundingClientRect();
          return l.right + 8 > c.left && l.left - 8 < c.right && l.bottom + 8 > c.top - shift && l.top - 8 < c.bottom - shift;
        });
      });
    }
    root.classList.toggle("site-cat-tucked", tuck);
  }
  function schedulePageEnd() {
    if (!endFrame) endFrame = requestAnimationFrame(syncPageEnd);
  }
  window.addEventListener("scroll", schedulePageEnd, { passive: true });

  // While scrolling, the dock dims so it doesn't compete with the page, and comes back to full
  // strength a moment after scrolling stops (or right away on hover or keyboard focus, see CSS).
  // On phones (every page) and on case studies, it slides away instead while reading down and comes back
  // on scrolling up, near the top or the end of the page, or when keyboard focus moves into it.
  const phoneWidth = window.matchMedia("(max-width: 809.98px)");
  let lastScrollY = window.scrollY;
  let dimTimer = 0;
  function syncDockOnScroll() {
    if (!localHeader?.isConnected) return;
    const y = window.scrollY;
    const slides = phoneWidth.matches || caseStudies.test(location.pathname);
    // Where the dock slides away instead, it isn't dimmed, so it comes back at full strength.
    if (y > 80 && !slides) {
      localHeader.dataset.dim = "true";
      clearTimeout(dimTimer);
      dimTimer = setTimeout(() => { if (localHeader) localHeader.dataset.dim = "false"; }, 900);
    } else {
      localHeader.dataset.dim = "false";
    }
    if (!slides) {
      localHeader.dataset.hidden = "false";
      return;
    }
    const dy = y - lastScrollY;
    if (Math.abs(dy) < 8) return;
    lastScrollY = y;
    const nearEdge = y < 160 || document.documentElement.classList.contains("site-at-end");
    const hide = dy > 0 && !nearEdge && !localHeader.contains(document.activeElement);
    localHeader.dataset.hidden = String(hide);
  }
  window.addEventListener("scroll", syncDockOnScroll, { passive: true });
  document.addEventListener("focusin", (event) => {
    if (localHeader?.contains(event.target)) localHeader.dataset.hidden = "false";
  });
  window.addEventListener("resize", schedulePageEnd);

  new MutationObserver(scheduleScan).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  // Registered first so a "Back to top" link is never treated as a page navigation.
  document.addEventListener("click", handleBackToTop, true);
  document.addEventListener("click", handleLocalNavigation, true);
  window.addEventListener("popstate", scheduleScan);
  window.addEventListener("hashchange", scheduleScan);
  window.matchMedia("(max-width: 900px)").addEventListener("change", scheduleScan);
  // The cat scales with the viewport width.
  window.addEventListener("resize", scheduleScan);
  scheduleScan();
})();
