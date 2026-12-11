/**
 * GOTRI PG - Booking & Visit Enquiry Modal Controller
 */
document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("booking-modal");
  if (!modal) return;

  const form = document.getElementById("booking-form");
  const successBox = document.getElementById("booking-success");
  const whatsappBtn = document.getElementById("booking-whatsapp-btn");

  const openModal = (prefill = {}) => {
    if (form) {
      form.style.display = "block";
      if (successBox) successBox.style.display = "none";
      if (prefill.occupation && form.elements["occupation"]) {
        form.elements["occupation"].value = prefill.occupation;
      }
      if (prefill.preference && form.elements["preference"]) {
        form.elements["preference"].value = prefill.preference;
      }
      if (prefill.roomType && form.elements["roomType"]) {
        form.elements["roomType"].value = prefill.roomType;
      }
      if (prefill.moveIn && form.elements["moveIn"]) {
        form.elements["moveIn"].value = prefill.moveIn;
      }
      if (prefill.requirements && form.elements["requirements"]) {
        form.elements["requirements"].value = prefill.requirements;
      }
    }
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    modal.classList.remove("open");
    document.body.style.overflow = "";
  };

  window.openBookingModal = openModal;
  window.closeBookingModal = closeModal;

  document.querySelectorAll("[data-open-booking]").forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      const room = trigger.getAttribute("data-room") || "";
      const pref = trigger.getAttribute("data-preference") || "";
      openModal({ roomType: room, preference: pref });
    });
  });

  modal.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", closeModal);
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeModal();
    }
  });

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = form.elements["fullName"].value.trim();
      const mobile = form.elements["mobile"].value.trim();
      const preference = form.elements["preference"].value;
      const occupation = form.elements["occupation"].value;
      const roomType = form.elements["roomType"].value;
      const moveIn = form.elements["moveIn"].value || "Not specified";
      const visitDate = form.elements["visitDate"].value || "Not specified";
      const requirements = form.elements["requirements"].value.trim() || "None";

      if (!name || mobile.length < 10) {
        if (window.showToast) {
          window.showToast("Please enter your full name and a valid 10-digit mobile number.");
        }
        return;
      }

      const message =
`Hello GOTRI PG,

I am interested in your PG accommodation.

Name: ${name}
Mobile Number: ${mobile}
Profile: ${occupation}
Accommodation Preference: ${preference}
Room Type: ${roomType}
Move-in Date: ${moveIn}
Preferred Visit Date: ${visitDate}
Additional Requirements: ${requirements}

Please share the room availability, rental charges and other details.

Thank you.`;

      const cfg = window.GOTRI_CONFIG || { whatsappEnabled: true, whatsappBaseUrl: "https://wa.me/918155887965" };
      if (whatsappBtn && cfg.whatsappEnabled) {
        whatsappBtn.href = `${cfg.whatsappBaseUrl}?text=${encodeURIComponent(message)}`;
        whatsappBtn.style.display = "inline-flex";
      } else if (whatsappBtn) {
        whatsappBtn.style.display = "none";
      }

      form.style.display = "none";
      if (successBox) successBox.style.display = "block";
    });
  }
});
