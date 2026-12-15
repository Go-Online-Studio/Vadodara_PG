/**
 * GOTRI PG - Core UI & Navigation Controller
 */
document.addEventListener("DOMContentLoaded", () => {
  // Initialize Lucide icons if loaded
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Dynamic copyright year
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // Scroll Progress & Navbar State (rAF-throttled, avoids forced layout reflow per scroll frame)
  const progressEl = document.querySelector(".scroll-progress");
  const navbar = document.querySelector(".navbar");
  let cachedDocHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  let scrollTicking = false;

  const updateDocHeight = () => {
    cachedDocHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(updateDocHeight, 200);
  }, { passive: true });
  window.addEventListener("load", updateDocHeight, { passive: true });

  const applyScrollUI = () => {
    scrollTicking = false;
    const scrollTop = window.scrollY;
    if (progressEl && cachedDocHeight > 0) {
      progressEl.style.width = `${Math.min(100, (scrollTop / cachedDocHeight) * 100)}%`;
    }
    if (navbar) {
      navbar.classList.toggle("scrolled", scrollTop > 40);
    }
  };

  const handleScroll = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(applyScrollUI);
    }
  };
  window.addEventListener("scroll", handleScroll, { passive: true });
  applyScrollUI();

  // Mobile Menu Toggle
  const hamburger = document.querySelector(".hamburger");
  const mobileMenu = document.querySelector(".mobile-menu");
  if (hamburger && mobileMenu) {
    hamburger.addEventListener("click", () => {
      const isOpen = mobileMenu.classList.toggle("open");
      hamburger.classList.toggle("active", isOpen);
      hamburger.setAttribute("aria-expanded", String(isOpen));
      document.body.style.overflow = isOpen ? "hidden" : "";
    });

    mobileMenu.querySelectorAll("a, button").forEach((item) => {
      item.addEventListener("click", () => {
        mobileMenu.classList.remove("open");
        hamburger.classList.remove("active");
        hamburger.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });
  }

  // Floating Contact Widget Toggle
  const floatingWidget = document.querySelector(".floating-widget");
  const floatingToggle = document.querySelector(".floating-toggle");
  if (floatingWidget && floatingToggle) {
    floatingToggle.addEventListener("click", () => {
      const isOpen = floatingWidget.classList.toggle("open");
      floatingToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Copy to Clipboard Buttons
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy");
      const label = btn.getAttribute("data-copy-label") || "Copied to clipboard";
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        showToast("Please copy manually: " + text);
      }
    });
  });

  // Back to top
  document.querySelectorAll("[data-back-to-top]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Re-sync Google Maps iframe when switching between desktop/mobile (e.g. Chrome DevTools)
  const mapQuery = window.matchMedia("(max-width: 768px)");
  const refreshMaps = () => {
    document.querySelectorAll(".mapWrap iframe").forEach((frame) => {
      frame.src = frame.src;
    });
  };
  if (mapQuery.addEventListener) {
    mapQuery.addEventListener("change", refreshMaps);
  }
});

function showToast(message) {
  let toast = document.getElementById("gotri-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "gotri-toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}
window.showToast = showToast;
