// About page (about.html), styles in assets/css/about-page.css:
//  - each section fades up once as it scrolls in (skipped with reduced motion)
//  - on touch screens, the Off the clock boards turn from grey to color while they're mid-screen
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  document.documentElement.classList.add("js-appear");
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".ab-appear").forEach((el) => seen.observe(el));
}
if (matchMedia("(hover: none)").matches && "IntersectionObserver" in window) {
  const lit = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("is-lit", e.isIntersecting)), { rootMargin: "-35% 0px -35% 0px" });
  document.querySelectorAll(".ab-boards a").forEach((a) => lit.observe(a));
}
