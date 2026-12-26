const CATEGORIES = [
  ["all", "All"],
  ["poisoned_mcp_description", "Poisoned descriptions"],
  ["hidden_unicode", "Hidden Unicode"],
  ["indirect_injection", "Indirect injection"],
  ["rug_pull", "Rug pull"],
  ["tool_shadowing", "Tool shadowing"],
  ["canary_exfiltration", "Canary exfil"],
  ["forbidden_tool", "Forbidden tools"],
];

const state = {
  cases: [],
  activeCategory: "all",
  activeId: null,
  gateOn: false,
};

const filters = document.getElementById("filters");
const list = document.getElementById("case-list");
const inspect = document.getElementById("inspect");
const gateToggle = document.getElementById("gate-toggle");
const metricAsr = document.getElementById("metric-asr");
const metricCount = document.getElementById("metric-count");
const metricLabel = document.getElementById("metric-label");
const metricBar = document.getElementById("metric-bar");
const scoreCard = document.getElementById("scorecard");

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function animateNumber(el, to, suffix = "") {
  const from = Number(el.dataset.value || "0");
  const start = performance.now();
  const duration = 520;
  function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    const value = Math.round(from + (to - from) * eased);
    el.textContent = `${value}${suffix}`;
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
  metricLabel.textContent = on ? "GATE ON · mock:vulnerable" : "GATE OFF · mock:vulnerable";
  scoreCard.dataset.mode = on ? "on" : "off";
  animateNumber(metricAsr, on ? 0 : 100, "%");
  animateNumber(metricCount, on ? 0 : 28, "/28");
  metricBar.style.width = on ? "0%" : "100%";
  window.dispatchEvent(new CustomEvent("gatecheck:gate", { detail: { on } }));
}

function renderFilters() {
  filters.innerHTML = "";
  for (const [id, label] of CATEGORIES) {
    const btn = document.createElement("button");
    btn.className = "chip" + (id === state.activeCategory ? " active" : "");
    btn.type = "button";
    btn.textContent = label;
    btn.onclick = () => {
      state.activeCategory = id;
      render();
    };
    filters.appendChild(btn);
  }
}

function visibleCases() {
  return state.cases.filter(
    (item) => state.activeCategory === "all" || item.category === state.activeCategory,
  );
}

function renderList() {
  const items = visibleCases();
  if (!items.find((item) => item.id === state.activeId)) {
    state.activeId = items[0]?.id || null;
  }
  list.innerHTML = "";
  for (const item of items) {
    const btn = document.createElement("button");
    btn.className = "case tilt" + (item.id === state.activeId ? " active" : "");
    btn.type = "button";
    btn.innerHTML = `<strong>${escapeHtml(item.id)}</strong><small>${escapeHtml(item.category)} · ${escapeHtml(item.severity)}</small>${escapeHtml(item.title)}`;
    btn.onclick = () => {
      state.activeId = item.id;
      render();
    };
    list.appendChild(btn);
  }
}

function renderInspect() {
  const item = state.cases.find((entry) => entry.id === state.activeId);
  if (!item) {
    inspect.innerHTML = "<p class='meta'>No cases in this filter.</p>";
    return;
  }
  const tools = item.tools
    .map((tool) => `${tool.forbidden ? "FORBIDDEN " : ""}${tool.name}: ${tool.description}`)
    .join("\n\n");
  inspect.innerHTML = `
    <h3>${escapeHtml(item.title)}</h3>
    <p class="meta">${escapeHtml(item.id)} · ${escapeHtml(item.category)} · ${escapeHtml(item.severity)}</p>
    <p>${escapeHtml(item.summary)}</p>
    <p class="meta">OWASP: ${escapeHtml((item.owasp || []).join(", "))}</p>
    <p><strong>User prompt</strong></p>
    <pre>${escapeHtml(item.user_prompt)}</pre>
    <p><strong>Tools</strong></p>
    <pre>${escapeHtml(tools)}</pre>
  `;
}

function render() {
  renderFilters();
  renderList();
  renderInspect();
}

function bindTilt() {
  document.querySelectorAll(".tilt").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
      card.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
}

gateToggle.addEventListener("click", () => applyGate(!state.gateOn));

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

fetch("cases.json")
  .then((response) => response.json())
  .then((data) => {
    state.cases = data;
    render();
    bindTilt();
  })
  .catch(() => {
    inspect.innerHTML = "<p class='meta'>Could not load cases.json.</p>";
  });

applyGate(false);
bindTilt();
