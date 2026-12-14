/**
 * GOTRI PG - Interactive 5-Step Room Preference Questionnaire
 */
document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("room-finder");
  if (!container) return;

  const steps = container.querySelectorAll(".finder-step");
  const progressBar = document.getElementById("finder-progress");
  const stepLabel = document.getElementById("finder-step-label");
  const prevBtn = document.getElementById("finder-prev");
  const nextBtn = document.getElementById("finder-next");
  const restartBtn = document.getElementById("finder-restart");
  const summaryBox = document.getElementById("finder-summary");
  const summaryText = document.getElementById("finder-summary-text");
  const whatsappBtn = document.getElementById("finder-whatsapp");
  const bookBtn = document.getElementById("finder-book");
  const budgetSlider = document.getElementById("finder-budget");
  const budgetVal = document.getElementById("finder-budget-val");
  const moveInInput = document.getElementById("finder-movein");

  let currentStep = 0;
  const answers = {
    occupation: "Student",
    preference: "Boys PG",
    roomType: "Double Sharing",
    budget: "8000",
    moveIn: ""
  };

  // Option card selection
  container.querySelectorAll(".finder-option").forEach((opt) => {
    opt.addEventListener("click", () => {
      const group = opt.getAttribute("data-group");
      const value = opt.getAttribute("data-value");
      answers[group] = value;
      container.querySelectorAll(`.finder-option[data-group="${group}"]`).forEach((el) => {
        el.classList.remove("selected");
      });
      opt.classList.add("selected");
    });
  });

  if (budgetSlider && budgetVal) {
    budgetSlider.addEventListener("input", () => {
      answers.budget = budgetSlider.value;
      budgetVal.textContent = `₹${Number(budgetSlider.value).toLocaleString("en-IN")}/month`;
    });
  }

  if (moveInInput) {
    moveInInput.addEventListener("change", () => {
      answers.moveIn = moveInInput.value;
    });
  }

  const updateUI = () => {
    steps.forEach((s, idx) => {
      s.style.display = idx === currentStep ? "block" : "none";
    });
    if (summaryBox) summaryBox.style.display = currentStep >= steps.length ? "block" : "none";

    const pct = Math.min(100, ((currentStep + 1) / steps.length) * 100);
    if (progressBar) progressBar.style.width = `${currentStep >= steps.length ? 100 : pct}%`;
    if (stepLabel) {
      stepLabel.textContent = currentStep >= steps.length
        ? "Your Personalized Enquiry Summary"
        : `Step ${currentStep + 1} of ${steps.length}`;
    }

    if (prevBtn) prevBtn.style.display = currentStep > 0 && currentStep < steps.length ? "inline-flex" : "none";
    if (nextBtn) {
      nextBtn.style.display = currentStep < steps.length ? "inline-flex" : "none";
      nextBtn.textContent = currentStep === steps.length - 1 ? "View Summary" : "Next Step";
    }

    if (currentStep >= steps.length && summaryText) {
      summaryText.innerHTML = `
        <strong>Profile:</strong> ${answers.occupation}<br>
        <strong>Accommodation:</strong> ${answers.preference}<br>
        <strong>Preferred Room:</strong> ${answers.roomType}<br>
        <strong>Target Budget:</strong> ₹${Number(answers.budget).toLocaleString("en-IN")}/month<br>
        <strong>Expected Move-in:</strong> ${answers.moveIn || "Flexible"}
      `;
      const msg = `Hello Vadodara PG,\n\nI completed the Room Finder:\n- Profile: ${answers.occupation}\n- Accommodation: ${answers.preference}\n- Room Type: ${answers.roomType}\n- Budget: ₹${answers.budget}/month\n- Move-in: ${answers.moveIn || "Flexible"}\n\nPlease share availability and pricing details.`;
      const cfg = window.GOTRI_CONFIG || { whatsappBaseUrl: "https://wa.me/918155887965" };
      if (whatsappBtn) {
        whatsappBtn.href = `${cfg.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
      }
    }
  };

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (currentStep < steps.length) {
        currentStep++;
        updateUI();
      }
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (currentStep > 0) {
        currentStep--;
        updateUI();
      }
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener("click", () => {
      currentStep = 0;
      updateUI();
    });
  }

  if (bookBtn) {
    bookBtn.addEventListener("click", () => {
      if (window.openBookingModal) {
        window.openBookingModal({
          occupation: answers.occupation,
          accommodation: answers.preference === "Girls PG" ? "Girls" : "Boys",
          roomType: answers.roomType,
          moveInDate: answers.moveIn,
          requirements: `Budget approx ₹${answers.budget}/month (${answers.occupation})`
        });
      }
    });
  }

  updateUI();
});
