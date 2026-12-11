/**
 * GOTRI PG - Smart Monthly Budget Calculator
 */
document.addEventListener("DOMContentLoaded", () => {
  const calc = document.getElementById("budget-calculator");
  if (!calc) return;

  const fields = ["rent", "food", "transport", "electricity", "internet", "personal", "other"];
  const totalBudgetInput = document.getElementById("calc-income");
  const monthlyOut = document.getElementById("calc-monthly-total");
  const yearlyOut = document.getElementById("calc-yearly-total");
  const remainingOut = document.getElementById("calc-remaining");
  const resetBtn = document.getElementById("calc-reset");

  const updateCalc = () => {
    let monthlyTotal = 0;
    fields.forEach((f) => {
      const input = document.getElementById(`calc-${f}`);
      const valEl = document.getElementById(`calc-${f}-val`);
      if (input) {
        const val = Number(input.value) || 0;
        monthlyTotal += val;
        if (valEl) valEl.textContent = `₹${val.toLocaleString("en-IN")}`;
      }
    });

    const totalBudget = totalBudgetInput ? Number(totalBudgetInput.value) || 0 : 0;
    const budgetValEl = document.getElementById("calc-income-val");
    if (budgetValEl) budgetValEl.textContent = `₹${totalBudget.toLocaleString("en-IN")}`;

    const yearlyTotal = monthlyTotal * 12;
    const remaining = totalBudget - monthlyTotal;

    if (monthlyOut) monthlyOut.textContent = `₹${monthlyTotal.toLocaleString("en-IN")}`;
    if (yearlyOut) yearlyOut.textContent = `₹${yearlyTotal.toLocaleString("en-IN")}`;
    if (remainingOut) {
      remainingOut.textContent = `₹${remaining.toLocaleString("en-IN")}`;
      remainingOut.style.color = remaining < 0 ? "#dc2626" : "var(--gold)";
    }

    // Update comparison bars
    fields.forEach((f) => {
      const input = document.getElementById(`calc-${f}`);
      const bar = document.getElementById(`bar-${f}`);
      if (input && bar) {
        const pct = monthlyTotal > 0 ? ((Number(input.value) || 0) / monthlyTotal) * 100 : 0;
        bar.style.width = `${pct.toFixed(1)}%`;
      }
    });
  };

  calc.querySelectorAll("input[type='range']").forEach((slider) => {
    slider.addEventListener("input", updateCalc);
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      calc.querySelectorAll("input[type='range']").forEach((slider) => {
        slider.value = slider.getAttribute("data-default") || slider.min;
      });
      updateCalc();
    });
  }

  updateCalc();
});
