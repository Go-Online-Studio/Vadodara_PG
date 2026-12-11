/**
 * GOTRI PG - Gallery Filter & Lightbox Controller
 */
document.addEventListener("DOMContentLoaded", () => {
  const filterBtns = document.querySelectorAll("[data-gallery-filter]");
  const items = document.querySelectorAll("[data-gallery-item]");
  const lightbox = document.getElementById("gallery-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const prevBtn = document.getElementById("lightbox-prev");
  const nextBtn = document.getElementById("lightbox-next");
  const closeBtn = document.getElementById("lightbox-close");

  let visibleItems = Array.from(items);
  let currentIndex = 0;

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.getAttribute("data-gallery-filter");
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      visibleItems = [];
      items.forEach((item) => {
        const cat = item.getAttribute("data-category");
        if (filter === "all" || cat === filter) {
          item.style.display = "block";
          visibleItems.push(item);
        } else {
          item.style.display = "none";
        }
      });
    });
  });

  const openLightbox = (index) => {
    if (!lightbox || !visibleItems.length) return;
    currentIndex = (index + visibleItems.length) % visibleItems.length;
    const item = visibleItems[currentIndex];
    const img = item.querySelector("img");
    if (lightboxImg && img) {
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
    }
    if (lightboxCaption && img) {
      lightboxCaption.textContent = img.alt;
    }
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  };

  items.forEach((item) => {
    item.addEventListener("click", () => {
      const idx = visibleItems.indexOf(item);
      openLightbox(idx >= 0 ? idx : 0);
    });
  });

  if (prevBtn) prevBtn.addEventListener("click", () => openLightbox(currentIndex - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => openLightbox(currentIndex + 1));
  if (closeBtn) closeBtn.addEventListener("click", closeLightbox);

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!lightbox || !lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") openLightbox(currentIndex - 1);
    if (e.key === "ArrowRight") openLightbox(currentIndex + 1);
  });
});
