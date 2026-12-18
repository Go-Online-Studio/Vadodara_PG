/**
 * Vadodara PG - Booking & Visit Enquiry Modal Controller
 * Integrates the shared Schedule a Visit / Enquire form with:
 *   1. Supabase (PostgreSQL `public.enquiries` table via JS SDK v2, publishable key)
 *   2. Google Apps Script (Google Sheets backend via POST + no-cors)
 *   3. WhatsApp enquiry handoff
 */
document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("booking-modal");
  if (!modal) return;

  const form = document.getElementById("booking-form");
  const successBox = document.getElementById("booking-success");
  const successNote = successBox ? successBox.querySelector("p.text-muted") : null;
  const whatsappBtn = document.getElementById("booking-whatsapp-btn");

  const DEFAULT_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbwy5LmmZ6_wizvASV5I-cs-MTM-RNjBMPf5Gs0Gm5lF0xMKQFpu7Ynr1L8HoMoS1DHA4w/exec";

  const DEFAULT_LOCAL_BACKEND_URL = "http://localhost:3000/api/enquiries";

  const isLocalDevelopment = () =>
    ["localhost", "127.0.0.1"].includes(window.location.hostname);

  const DEFAULT_SUPABASE = {
    url: "https://lecwnpczslsxgdmrbxlm.supabase.co",
    publishableKey: "sb_publishable_9NARlWpdMVl-lvyXpr6E1w_XRPfdGY8",
    table: "enquiries",
    schema: "public"
  };

  let cachedSupabaseClient = null;

  const getSupabaseClient = () => {
    if (cachedSupabaseClient) return cachedSupabaseClient;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      return null;
    }
    const cfg = window.GOTRI_CONFIG || {};
    const sbCfg = cfg.supabase || DEFAULT_SUPABASE;
    const baseUrl = String(sbCfg.url || DEFAULT_SUPABASE.url).replace(/\/rest\/v1\/?$/, "");
    const key = String(sbCfg.publishableKey || DEFAULT_SUPABASE.publishableKey).trim();
    if (!baseUrl || !key) return null;

    cachedSupabaseClient = window.supabase.createClient(baseUrl, key, {
      db: { schema: sbCfg.schema || "public" },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    return cachedSupabaseClient;
  };

  const notify = (msg) => {
    if (typeof window.showToast === "function") {
      window.showToast(msg);
    } else {
      alert(msg);
    }
  };

  /**
   * Normalize and validate a 10-digit Indian mobile number.
   * Strips formatting characters and an optional leading +91/91 or 0 prefix.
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

  /**
   * Sanitize untrusted plain-text input (removes control characters, trims, bounds length).
   */
  const sanitizeText = (raw, maxLen) => {
    const cleaned = String(raw || "")
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return maxLen ? cleaned.slice(0, maxLen) : cleaned;
  };

  /**
   * Normalize optional date input to YYYY-MM-DD or null when empty/invalid.
   */
  const normalizeOptionalDate = (raw) => {
    const val = String(raw || "").trim();
    if (!val) return null;
    return /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : null;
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
        const roomSelect = form.elements["roomType"];
        const hasOpt = Array.from(roomSelect.options).some((o) => o.value === prefill.roomType);
        if (hasOpt) {
          roomSelect.value = prefill.roomType;
        }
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
    if (trigger.dataset.bookingTriggerBound === "true") return;
    trigger.dataset.bookingTriggerBound = "true";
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

    const setSubmitLoading = (loading) => {
      isSubmitting = loading;
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      if (loading) {
        submitBtn.innerHTML =
          '<span class="btn-spinner" aria-hidden="true"></span>Submitting Enquiry...';
      } else {
        submitBtn.textContent = originalBtnText;
      }
    };

    const submitToGoogleSheets = async (scriptUrl, payload) => {
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 3500) : null;
      try {
        // Opaque no-cors POST: we cannot inspect server status or confirm storage
        await fetch(scriptUrl, {
          method: "POST",
          mode: "no-cors",
          keepalive: true,
          signal: controller ? controller.signal : undefined,
          body: payload
        });
        return { attempted: true, error: null };
      } catch (err) {
        return { attempted: true, error: err };
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    const submitToExpressBackend = async (record) => {
      const cfg = window.GOTRI_CONFIG || {};
      const apiUrl = cfg.localBackendEnquiryUrl || DEFAULT_LOCAL_BACKEND_URL;
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 5000) : null;

      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          signal: controller ? controller.signal : undefined,
          body: JSON.stringify(record)
        });

        let data = null;
        try {
          data = await res.json();
        } catch (_) {
          data = null;
        }

        if (!res.ok || !data || data.success !== true) {
          const errMsg = (data && data.message) || `Backend API error (${res.status})`;
          return { ok: false, error: new Error(errMsg) };
        }
        return { ok: true, error: null };
      } catch (err) {
        return { ok: false, error: err };
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    const submitToSupabase = async (record) => {
      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, error: new Error("Supabase SDK unavailable") };
      }
      const cfg = window.GOTRI_CONFIG || {};
      const tableName = (cfg.supabase && cfg.supabase.table) || DEFAULT_SUPABASE.table;

      // Do NOT call .select() after .insert() because public SELECT is restricted by RLS
      const insertPromise = client.from(tableName).insert([record]);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Supabase request timed out")), 4500)
      );

      try {
        const res = await Promise.race([insertPromise, timeoutPromise]);
        if (res && res.error) {
          return { ok: false, error: res.error };
        }
        return { ok: true, error: null };
      } catch (err) {
        return { ok: false, error: err };
      }
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const fullName = sanitizeText(form.elements["fullName"]?.value, 120);
      const rawMobile = String(form.elements["mobile"]?.value || "").trim();
      const email = sanitizeText(form.elements["email"]?.value, 160);
      const accommodation = sanitizeText(
        form.elements["accommodation"]?.value || form.elements["preference"]?.value,
        60
      );
      const occupation = sanitizeText(form.elements["occupation"]?.value, 80);
      const roomType = sanitizeText(form.elements["roomType"]?.value, 80);
      const moveInDate = normalizeOptionalDate(
        form.elements["moveInDate"]?.value || form.elements["moveIn"]?.value
      );
      const visitDate = normalizeOptionalDate(form.elements["visitDate"]?.value);
      const requirements = sanitizeText(form.elements["requirements"]?.value, 1000);

      // Validate required fields before sending any backend request
      if (fullName.length < 2) {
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

      // 1. Google Sheets URLSearchParams payload
      const sheetsPayload = new URLSearchParams({
        fullName,
        mobile: validMobile,
        email,
        accommodation,
        occupation,
        roomType,
        moveInDate: moveInDate || "",
        visitDate: visitDate || "",
        requirements
      });

      // 2. Supabase `public.enquiries` record (empty optional dates -> null)
      const supabaseRecord = {
        full_name: fullName,
        mobile: validMobile,
        email: email || null,
        accommodation,
        occupation: occupation || null,
        room_type: roomType || null,
        move_in_date: moveInDate,
        visit_date: visitDate,
        requirements: requirements || null
      };

      const cfg = window.GOTRI_CONFIG || {
        whatsappEnabled: true,
        whatsappBaseUrl: "https://wa.me/918155887965"
      };
      const scriptUrl = cfg.enquiryScriptUrl || DEFAULT_SCRIPT_URL;

      setSubmitLoading(true);

      // Prevent duplicate database inserts:
      // - On localhost / 127.0.0.1, save through the Node.js + Express backend API.
      // - On production GitHub Pages, keep the existing direct Supabase SDK call.
      // Google Sheets runs independently in both environments.
      const dbSubmitPromise = isLocalDevelopment()
        ? submitToExpressBackend(supabaseRecord)
        : submitToSupabase(supabaseRecord);

      const [sheetsResult, dbResult] = await Promise.all([
        submitToGoogleSheets(scriptUrl, sheetsPayload),
        dbSubmitPromise
      ]);

      setSubmitLoading(false);

      if (sheetsResult.error) {
        console.warn("Google Sheets submission failed or timed out:", sheetsResult.error);
      }
      if (!dbResult.ok) {
        console.warn("Database enquiry save failed:", dbResult.error);
      }

      // Update status note truthfully: only confirm database storage if API returned success;
      // never claim Google Sheets confirmation based on an opaque no-cors response.
      if (successNote) {
        if (dbResult.ok) {
          successNote.textContent =
            "Your enquiry details have been saved. Send your enquiry via WhatsApp or call us at +91 81558 87965.";
        } else {
          successNote.textContent =
            "Your enquiry is ready. Please tap Send via WhatsApp below or call us at +91 81558 87965.";
        }
      }

      if (!dbResult.ok) {
        notify("Could not save directly right now — please tap Send via WhatsApp to complete.");
      }

      // Prepare WhatsApp enquiry link and show the Enquiry Ready screen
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
