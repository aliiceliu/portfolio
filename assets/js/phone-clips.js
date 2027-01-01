// Phone screen recordings on cards: play only while on screen, and never for reduced motion (the poster shows instead).
(() => {
  const clips = document.querySelectorAll("video[data-clip]");
  if (!clips.length || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    }
  }, { threshold: 0.25 });
  clips.forEach((v) => io.observe(v));
})();
