/**
 * Vadodara PG - Animations & Scroll Reveal Controller
 * Uses lightweight IntersectionObserver on mobile (<= 768px) for lag-free scrolling,
 * and GSAP ScrollTrigger on desktop (> 768px).
 */
document.addEventListener("DOMContentLoaded", () => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobileViewport = window.matchMedia("(max-width: 768px)").matches;

  // Hero Slideshow (paused when document is hidden to save battery/CPU)
  const heroSlides = document.querySelectorAll(".hero-slide");
  if (heroSlides.length > 1 && !prefersReduced) {
    let currentSlide = 0;
    setInterval(() => {
      if (document.hidden) return;
      heroSlides[currentSlide].classList.remove("active");
      currentSlide = (currentSlide + 1) % heroSlides.length;
      heroSlides[currentSlide].classList.add("active");
    }, 6000);
  }

  // On mobile viewports (<= 768px), skip heavy GSAP ScrollTrigger pinning/scrubbing
  // and reveal elements via lightweight IntersectionObserver.
  if (isMobileViewport || prefersReduced || !window.gsap) {
    const revealTargets = document.querySelectorAll(".reveal-up, .stagger-item");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      revealTargets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );

    revealTargets.forEach((el) => observer.observe(el));

    // Fail-safe so above-the-fold or fast-scrolled elements never remain hidden
    setTimeout(() => {
      revealTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.1) {
          el.classList.add("is-visible");
        }
      });
    }, 650);
    return;
  }

  if (window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    // Reveal elements on scroll (Desktop)
    gsap.utils.toArray(".reveal-up").forEach((el) => {
      gsap.from(el, {
        y: 32,
        opacity: 0,
        duration: 0.75,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 86%",
          once: true
        }
      });
    });

    // Staggered cards (Desktop)
    gsap.utils.toArray(".stagger-grid").forEach((grid) => {
      const items = grid.querySelectorAll(".stagger-item");
      if (!items.length) return;
      gsap.from(items, {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.12,
        ease: "power2.out",
        scrollTrigger: {
          trigger: grid,
          start: "top 84%",
          once: true
        }
      });
    });

    // Horizontal Gallery (Desktop pin & scrub)
    const horizTrack = document.querySelector(".horizontal-gallery-track");
    const horizWrap = document.querySelector(".horizontal-gallery-wrap");
    if (horizTrack && horizWrap) {
      let horizTween = null;

      const initHorizontalGallery = () => {
        if (horizTween) {
          if (horizTween.scrollTrigger) horizTween.scrollTrigger.kill();
          horizTween.kill();
          horizTween = null;
        }
        gsap.set(horizTrack, { clearProps: "x,transform" });

        const getScrollDist = () => Math.max(0, horizTrack.scrollWidth - window.innerWidth);

        horizTween = gsap.to(horizTrack, {
          x: () => -getScrollDist(),
          ease: "none",
          scrollTrigger: {
            trigger: horizWrap,
            start: "top top",
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            end: () => `+=${horizTrack.scrollWidth}`
          }
        });
      };

      initHorizontalGallery();

      let resizeTimer = null;
      let lastWidth = window.innerWidth;
      window.addEventListener("resize", () => {
        if (window.innerWidth === lastWidth) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          lastWidth = window.innerWidth;
          initHorizontalGallery();
          ScrollTrigger.refresh();
        }, 250);
      });

      window.addEventListener("load", () => {
        initHorizontalGallery();
        ScrollTrigger.refresh();
      });
    }
  }

  // Magnetic Buttons (Desktop)
  if (window.innerWidth > 960) {
    document.querySelectorAll(".magnetic-btn").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.18;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.18;
        gsap.to(btn, { x, y, duration: 0.25, ease: "power2.out" });
      });
      btn.addEventListener("mouseleave", () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.35, ease: "power2.out" });
      });
    });
  }
});
