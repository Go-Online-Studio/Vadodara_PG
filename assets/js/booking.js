/**
 * Vadodara PG - Booking & Visit Enquiry Modal Controller
 * Integrates the shared Schedule a Visit / Enquire form with Google Apps Script
 * (Google Sheets backend) and preserves the WhatsApp enquiry workflow.
 */
document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("booking-modal");
  if (!modal) return;

  const form = document.getElementById("booking-form");
  const successBox = document.getElementById("booking-success");
  const whatsappBtn = document.getElementById("booking-whatsapp-btn");

  const DEFAULT_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbzTd1mT4K-98izulIF1TvzPlLIa51o1IZJgVq_k4YJDw2gZ02QKm5nSU5JoSp65EgBH_w/exec";

  const notify = (msg) => {
    if (typeof window.showToast === "function") {
      window.showToast(msg);
    } else {
      alert(msg);
    }
  };

  /**
   * Normalize and validate a 10-digit Indian mobile number.
   * Strips formatting characters and an optional leading +91/91 country code.
   */
  const parseIndianMobile = (raw) => {
    let digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      digits = digits.slice(1);
    }
    return /^[6-9]\d{9}$/.test(digits) ? digits : null;
  };

  const openModal = (prefill = {}) => {
    if (form) {
      form.style.display = "block";
      if (successBox) successBox.style.display = "none";

      const accField = form.elements["accommodation"] || form.elements["preference"];
      const accValue = prefill.accommodation || prefill.preference;
      if (accValue && accField) {
        accField.value = accValue;
      }

      if (prefill.occupation && form.elements["occupation"]) {
        form.elements["occupation"].value = prefill.occupation;
      }
      if (prefill.roomType && form.elements["roomType"]) {
        form.elements["roomType"].value = prefill.roomType;
      }

      const moveInField = form.elements["moveInDate"] || form.elements["moveIn"];
      const moveInValue = prefill.moveInDate || prefill.moveIn;
      if (moveInValue && moveInField) {
        moveInField.value = moveInValue;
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
      openModal({ roomType: room, accommodation: pref });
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

  // Guard against duplicate submit listeners if script is evaluated more than once
  if (form && form.dataset.bound !== "true") {
    form.dataset.bound = "true";

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : "Prepare Enquiry";
    let isSubmitting = false;

    const setLoadingState = (loading) => {
      isSubmitting = loading;
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      if (loading) {
        submitBtn.innerHTML =
          '<span class="btn-spinner" aria-hidden="true"></span>Preparing Enquiry...';
      } else {
        submitBtn.textContent = originalBtnText;
      }
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const fullName = (form.elements["fullName"]?.value || "").trim();
      const rawMobile = (form.elements["mobile"]?.value || "").trim();
      const email = (form.elements["email"]?.value || "").trim();
      const accommodation = (
        form.elements["accommodation"]?.value ||
        form.elements["preference"]?.value ||
        ""
      ).trim();
      const occupation = (form.elements["occupation"]?.value || "").trim();
      const roomType = (form.elements["roomType"]?.value || "").trim();
      const moveInDate =
        (form.elements["moveInDate"]?.value || form.elements["moveIn"]?.value || "").trim();
      const visitDate = (form.elements["visitDate"]?.value || "").trim();
      const requirements = (form.elements["requirements"]?.value || "").trim();

      // Validate required fields before sending to Google Apps Script
      if (!fullName) {
        notify("Please enter your full name.");
        form.elements["fullName"]?.focus();
        return;
      }

      const validMobile = parseIndianMobile(rawMobile);
      if (!validMobile) {
        notify("Please enter a valid 10-digit Indian mobile number.");
        form.elements["mobile"]?.focus();
        return;
      }

      if (!accommodation) {
        notify("Please select your accommodation preference.");
        (form.elements["accommodation"] || form.elements["preference"])?.focus();
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        notify("Please enter a valid email address or leave it blank.");
        form.elements["email"]?.focus();
        return;
      }

      // Build URLSearchParams payload matching the Google Apps Script sheet columns
      const payload = new URLSearchParams({
        fullName,
        mobile: validMobile,
        email,
        accommodation,
        occupation,
        roomType,
        moveInDate,
        visitDate,
        requirements
      });

      const cfg = window.GOTRI_CONFIG || {
        whatsappEnabled: true,
        whatsappBaseUrl: "https://wa.me/918155887965"
      };
      const scriptUrl = cfg.enquiryScriptUrl || DEFAULT_SCRIPT_URL;

      setLoadingState(true);

      // Send enquiry to Google Apps Script in no-cors mode (compatible with GitHub Pages).
      // Because no-cors returns an opaque response, we cannot verify server status directly;
      // on network errors we log gracefully and still allow the user to proceed via WhatsApp.
      try {
        await fetch(scriptUrl, {
          method: "POST",
          mode: "no-cors",
          body: payload
        });
      } catch (err) {
        console.warn("Enquiry backend submission encountered a network error:", err);
      } finally {
        setLoadingState(false);
      }

      // Prepare WhatsApp enquiry link and show the existing Enquiry Ready screen
      const message = `Hello Vadodara PG,

I am interested in your PG accommodation.

Name: ${fullName}
Mobile Number: ${validMobile}${email ? `\nEmail: ${email}` : ""}
Profile: ${occupation || "Not specified"}
Accommodation Preference: ${accommodation}
Room Type: ${roomType || "Not specified"}
Move-in Date: ${moveInDate || "Not specified"}
Preferred Visit Date: ${visitDate || "Not specified"}
Additional Requirements: ${requirements || "None"}

Please share the room availability, rental charges and other details.

Thank you.`;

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
