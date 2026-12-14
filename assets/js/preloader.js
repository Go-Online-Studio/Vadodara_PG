/**
 * GOTRI PG - "Welcome Home" Preloader Controller
 * Plays once per browser tab session with a 2.2s fail-safe.
 */
(function () {
  const preloader = document.getElementById("gotri-preloader");
  if (!preloader) return;

  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const navEntry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  const isReload = navEntry && navEntry.type === "reload";
  let alreadySeen = false;
  try {
    alreadySeen = !isReload && sessionStorage.getItem("gotri_preloader_seen") === "true";
  } catch {
    alreadySeen = false;
  }

  const hideImmediately = () => {
    preloader.classList.add("is-hidden");
    preloader.setAttribute("aria-hidden", "true");
    document.body.classList.add("gotri-hero-ready");
  };

  const isMobile = window.matchMedia && window.matchMedia("(max-width: 768px)").matches;
  if (alreadySeen || prefersReduced || isMobile) {
    hideImmediately();
    return;
  }

  let finished = false;
  const finishLoader = () => {
    if (finished) return;
    finished = true;
    try {
      sessionStorage.setItem("gotri_preloader_seen", "true");
    } catch {
      // Ignore storage errors
    }
    preloader.classList.add("is-leaving");
    document.body.classList.add("gotri-hero-ready");

    setTimeout(() => {
      preloader.classList.add("is-hidden");
      preloader.setAttribute("aria-hidden", "true");
    }, 780);
  };

  // Normal ~1.45s sequence before curtain reveal
  setTimeout(finishLoader, 1450);

  // Fail-safe max 2.2s
  setTimeout(finishLoader, 2200);
})();
