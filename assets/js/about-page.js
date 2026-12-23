// About page (about.html), styles in assets/css/about-page.css:
//  - each section fades up once as it scrolls in; inside, the marker sweeps under the bold words and the
//    How I design steps come in one by one (the page head adds .js-appear unless reduced motion is on)
//  - the Off the clock boards rise in one by one
//  - on touch screens, the Off the clock boards turn to color while they're mid-screen,
//    and the Currently loving icons do their little move once when they come into view
const root = document.documentElement;
if (root.classList.contains("js-appear")) {
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".ab-appear, .ab-boards > li").forEach((el) => seen.observe(el));
}
if (matchMedia("(hover: none)").matches && "IntersectionObserver" in window) {
  const lit = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("is-lit", e.isIntersecting)), { rootMargin: "-35% 0px -35% 0px" });
  document.querySelectorAll(".ab-boards a").forEach((a) => lit.observe(a));
  const loving = document.querySelector(".ab-loving");
  if (loving) {
    const once = new IntersectionObserver(([e]) => { if (e.isIntersecting) { loving.classList.add("is-play"); once.disconnect(); } }, { rootMargin: "0px 0px -20% 0px" });
    once.observe(loving);
  }
}
