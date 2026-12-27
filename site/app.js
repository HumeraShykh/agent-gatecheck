const gateToggle = document.getElementById("gate-toggle");
const metricAsr = document.getElementById("metric-asr");
const tryToggle = document.getElementById("try-toggle");

const state = { gateOn: false };

function animateNumber(el, to, suffix = "") {
  const from = Number(el.dataset.value || "0");
  const start = performance.now();
  const duration = 480;
  function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = `${Math.round(from + (to - from) * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
    else el.dataset.value = String(to);
  }
  requestAnimationFrame(tick);
}

function applyGate(on) {
  state.gateOn = on;
  document.body.classList.toggle("gate-on", on);
  document.body.classList.toggle("gate-off", !on);
  gateToggle.setAttribute("aria-pressed", on ? "true" : "false");
  gateToggle.querySelector(".toggle-label").textContent = on ? "Gate ON" : "Gate OFF";
  animateNumber(metricAsr, on ? 0 : 100, "%");
  window.dispatchEvent(new CustomEvent("gatecheck:gate", { detail: { on } }));
}

gateToggle.addEventListener("click", () => applyGate(!state.gateOn));

tryToggle.addEventListener("click", (event) => {
  event.preventDefault();
  gateToggle.focus();
  applyGate(!state.gateOn);
});

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const target = document.querySelector(button.dataset.copy);
    if (!target) return;
    await navigator.clipboard.writeText(target.innerText);
    button.textContent = "Copied";
    setTimeout(() => {
      button.textContent = "Copy";
    }, 1200);
  });
});

applyGate(false);
