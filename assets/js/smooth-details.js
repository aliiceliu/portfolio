// Smooth open/close for the case-study accordions (native <details>: .cs-acc, .cs-pp and .cs-note).
// The height eases between closed and open, and the content fades and slides in, instead of snapping.
// With "reduce motion" on, the browser's instant toggle is left alone.
(() => {
  const SELECTOR = "details.cs-acc > summary, details.cs-pp > summary, details.cs-note > summary";
  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function heightWhen(details, open) {
    const was = details.open;
    details.open = open;
    const h = details.getBoundingClientRect().height;
    details.open = was;
    return h;
  }

  function finish(details) {
    details.style.height = "";
    details.style.overflow = "";
    details.style.boxSizing = "";
    details._csAnim = null;
  }

  document.addEventListener("click", (event) => {
    const summary = event.target.closest(SELECTOR);
    if (!summary || event.defaultPrevented || reduce.matches) return;
    if (event.target.closest("a, button, input")) return;
    const details = summary.parentElement;
    if (!details.animate) return;
    event.preventDefault();

    const closing = details._csAnim ? details._csClosing === false : details.open;
    const start = details.getBoundingClientRect().height;
    if (details._csAnim) { details._csAnim.onfinish = details._csAnim.oncancel = null; details._csAnim.cancel(); details._csAnim = null; }
    const end = heightWhen(details, !closing);
    const duration = Math.round(Math.min(650, Math.max(320, Math.abs(end - start) * 0.55 + 220)));

    details.style.boxSizing = "border-box";
    details.style.overflow = "hidden";
    details.open = true;
    details._csClosing = closing;
    // The chevron turns as soon as the click lands.
    details.toggleAttribute("data-cs-closing", closing);

    const anim = details.animate({ height: [`${start}px`, `${end}px`] }, { duration, easing: EASE });
    details._csAnim = anim;

    const content = [...details.children].filter((child) => child !== summary);
    content.forEach((child) => {
      child.animate(
        closing
          ? [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-4px)" }]
          : [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
        { duration: closing ? duration * 0.6 : duration, easing: EASE, fill: "both" },
      ).onfinish = function () { this.cancel(); };
    });

    anim.onfinish = () => {
      if (closing) details.open = false;
      details.removeAttribute("data-cs-closing");
      finish(details);
    };
    anim.oncancel = () => {
      details.removeAttribute("data-cs-closing");
      finish(details);
    };
  });
})();
