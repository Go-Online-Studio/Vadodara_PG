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

  if (alreadySeen || prefersReduced) {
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
    }, 680);
  };

  // Smooth ~0.95s sequence before curtain reveal (fast on mobile & desktop)
  setTimeout(finishLoader, 950);

  // Fail-safe max 1.7s
  setTimeout(finishLoader, 1700);
})();
