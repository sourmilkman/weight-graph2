(function () {
  "use strict";

  const STORAGE_KEY = "weightGraphData.v1";
  const THEME_KEY = "weightGraphTheme.v1";
  const LBS_PER_STONE = 14;
  const KG_PER_LB = 0.45359237;

  const state = {
    data: loadData(),
    range: "30",
    editingId: null,
    message: "",
    today: toLocalDateInputValue(new Date())
  };

  const app = document.getElementById("app");

  function defaultData() {
    return {
      goalKg: null,
      entries: []
    };
  }

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !Array.isArray(saved.entries)) return defaultData();
      return {
        goalKg: Number.isFinite(saved.goalKg) ? saved.goalKg : null,
        entries: saved.entries
          .filter((entry) => entry && entry.date && Number.isFinite(entry.kg))
          .map((entry) => ({
            id: entry.id || createId(),
            date: entry.date,
            kg: entry.kg,
            note: entry.note || ""
          }))
          .sort((a, b) => a.date.localeCompare(b.date))
      };
    } catch {
      return defaultData();
    }
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    return `entry-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function stonesPoundsToKg(stones, pounds) {
    const st = Number(stones);
    const lb = Number(pounds);
    if (!Number.isFinite(st) || !Number.isFinite(lb) || st < 0 || lb < 0) return null;
    return (st * LBS_PER_STONE + lb) * KG_PER_LB;
  }

  function kgToPounds(kg) {
    return kg / KG_PER_LB;
  }

  function kgToStonePounds(kg) {
    const totalPounds = Math.max(0, kgToPounds(kg));
    const stones = Math.floor(totalPounds / LBS_PER_STONE);
    const pounds = Number((totalPounds - stones * LBS_PER_STONE).toFixed(2));
    return { stones, pounds };
  }

  function formatStonePounds(kg) {
    const value = kgToStonePounds(kg);
    return `${value.stones} st ${value.pounds.toFixed(2)} lb`;
  }

  function formatKg(kg) {
    return `${Math.max(0, kg).toFixed(2)} kg`;
  }

  function toLocalDateInputValue(date) {
    const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return offsetDate.toISOString().slice(0, 10);
  }

  function friendlyDate(dateString) {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short"
    }).format(new Date(`${dateString}T12:00:00`));
  }

  function currentEntry() {
    return state.data.entries.at(-1) || null;
  }

  function startingEntry() {
    return state.data.entries[0] || null;
  }

  function getProgress() {
    const start = startingEntry();
    const current = currentEntry();
    const goalKg = state.data.goalKg;

    if (!start || !current || !Number.isFinite(goalKg)) {
      return {
        percent: 0,
        lostKg: 0,
        remainingKg: 0,
        totalTargetKg: 0,
        hasEnoughData: false,
        reached: false
      };
    }

    const totalTargetKg = Math.max(0, start.kg - goalKg);
    const lostKg = Math.max(0, start.kg - current.kg);
    const remainingKg = Math.max(0, current.kg - goalKg);
    const percent = totalTargetKg === 0 ? 100 : Math.min(100, Math.max(0, (lostKg / totalTargetKg) * 100));

    return {
      percent,
      lostKg,
      remainingKg,
      totalTargetKg,
      hasEnoughData: true,
      reached: current.kg <= goalKg
    };
  }

  function getVisibleEntries() {
    if (state.range === "all") return state.data.entries;
    const days = Number(state.range);
    const cutoff = new Date(`${state.today}T12:00:00`);
    cutoff.setDate(cutoff.getDate() - days + 1);
    const cutoffValue = toLocalDateInputValue(cutoff);
    return state.data.entries.filter((entry) => entry.date >= cutoffValue);
  }

  function encouragement() {
    const progress = getProgress();
    const entries = state.data.entries;

    if (!state.data.goalKg) return "Set your goal. Give the work a clear direction.";
    if (!entries.length) return "Log the first weight. That is the starting line, and it counts.";
    if (progress.reached) return "Goal reached. You kept showing up, and that discipline brought you here.";
    if (entries.length === 1) return "The first entry is in. Come back tomorrow and keep the promise small but steady.";
    if (progress.percent >= 75) return "You are close now. Stay calm, stay consistent, and finish what you started.";
    if (progress.percent >= 40) return "This is the middle stretch. It is supposed to test you. Keep going anyway.";
    if (progress.lostKg > 0) return "Progress is already moving. Protect the routine and let the numbers follow.";
    return "Today still matters. Log honestly, reset your footing, and take the next right step.";
  }

  function render() {
    const theme = localStorage.getItem(THEME_KEY) || "dark";
    document.documentElement.dataset.theme = theme;
    const progress = getProgress();
    const latest = currentEntry();
    const start = startingEntry();
    const goalDisplay = state.data.goalKg ? formatStonePounds(state.data.goalKg) : "Not set";
    const latestDisplay = latest ? formatStonePounds(latest.kg) : "No entries yet";

    app.innerHTML = `
      <main class="shell">
        <header class="hero">
          <div>
            <p class="eyebrow">${new Intl.DateTimeFormat("en-GB", { dateStyle: "full" }).format(new Date())}</p>
            <h1>Weight Graph</h1>
          </div>
          <button class="icon-button" id="themeToggle" aria-label="Toggle theme" title="Toggle theme">
            ${theme === "dark" ? "☀" : "☾"}
          </button>
        </header>

        <section class="motivation" aria-live="polite">
          <span>Keep accountable</span>
          <strong>${encouragement()}</strong>
        </section>

        <section class="dashboard">
          <article class="stat primary">
            <span>Progress to goal</span>
            <strong>${progress.percent.toFixed(1)}%</strong>
            <div class="meter" aria-hidden="true"><i style="width:${progress.percent}%"></i></div>
          </article>
          <article class="stat">
            <span>Current weight</span>
            <strong>${latestDisplay}</strong>
            <small>${latest ? friendlyDate(latest.date) : "Add today's weight"}</small>
          </article>
          <article class="stat">
            <span>Goal weight</span>
            <strong>${goalDisplay}</strong>
            <small>${progress.reached ? "Goal reached" : "Target weight"}</small>
          </article>
          <article class="stat">
            <span>Still to lose</span>
            <strong>${progress.hasEnoughData ? formatStonePounds(progress.remainingKg) : "0 st 0.00 lb"}</strong>
            <small>${progress.hasEnoughData ? formatKg(progress.remainingKg) : "0.00 kg"}</small>
          </article>
        </section>

        <section class="workspace">
          <form class="panel form-panel" id="goalForm">
            <div class="section-heading">
              <h2>Goal</h2>
              <span>Target weight</span>
            </div>
            <div class="input-grid">
              <label>Stones<input id="goalStones" type="number" min="0" step="1" inputmode="numeric" required /></label>
              <label>Pounds<input id="goalPounds" type="number" min="0" max="13.99" step="0.01" inputmode="decimal" required /></label>
            </div>
            <button class="button" type="submit">Save goal</button>
          </form>

          <form class="panel form-panel" id="entryForm">
            <div class="section-heading">
              <h2>Daily weight</h2>
              <span>Lowest entry per day is kept</span>
            </div>
            <label>Date<input id="entryDate" type="date" value="${state.today}" required /></label>
            <div class="input-grid">
              <label>Stones<input id="entryStones" type="number" min="0" step="1" inputmode="numeric" required /></label>
              <label>Pounds<input id="entryPounds" type="number" min="0" max="13.99" step="0.01" inputmode="decimal" required /></label>
            </div>
            <button class="button" type="submit">Log weight</button>
            <p class="form-message" id="formMessage">${state.message}</p>
          </form>
        </section>

        <section class="panel chart-panel">
          <div class="chart-top">
            <div class="section-heading">
              <h2>Progress graph</h2>
              <span>${start ? `Starting weight: ${formatStonePounds(start.kg)}` : "First entry becomes your start"}</span>
            </div>
            <div class="segments" role="tablist" aria-label="Graph range">
              ${segmentButton("7", "7D")}
              ${segmentButton("30", "30D")}
              ${segmentButton("all", "All")}
            </div>
          </div>
          <canvas id="weightChart" width="900" height="380" aria-label="Weight progress line graph"></canvas>
        </section>

        <section class="panel history-panel">
          <div class="section-heading">
            <h2>History</h2>
            <span>${state.data.entries.length} saved ${state.data.entries.length === 1 ? "entry" : "entries"}</span>
          </div>
          <div class="history-list">
            ${renderHistory()}
          </div>
        </section>
      </main>
    `;

    hydrateForms();
    bindEvents();
    drawChart();
  }

  function segmentButton(value, label) {
    const selected = state.range === value ? "true" : "false";
    return `<button class="segment" data-range="${value}" role="tab" aria-selected="${selected}" type="button">${label}</button>`;
  }

  function renderHistory() {
    if (!state.data.entries.length) {
      return `<p class="empty">No weights logged yet. Start with today's number.</p>`;
    }

    return state.data.entries
      .slice()
      .reverse()
      .map((entry) => {
        if (state.editingId === entry.id) {
          const weight = kgToStonePounds(entry.kg);
          return `
            <form class="history-item editing" data-edit-id="${entry.id}">
              <input type="date" name="date" value="${entry.date}" required />
              <input type="number" name="stones" min="0" step="1" value="${weight.stones}" required />
              <input type="number" name="pounds" min="0" max="13.99" step="0.01" value="${weight.pounds.toFixed(2)}" required />
              <button class="mini-button" type="submit">Save</button>
              <button class="mini-button ghost" data-cancel-edit type="button">Cancel</button>
            </form>
          `;
        }

        return `
          <div class="history-item">
            <div>
              <strong>${formatStonePounds(entry.kg)}</strong>
              <span>${friendlyDate(entry.date)} · ${formatKg(entry.kg)}</span>
            </div>
            <div class="history-actions">
              <button class="mini-button" data-edit="${entry.id}" type="button">Edit</button>
              <button class="mini-button danger" data-delete="${entry.id}" type="button">Delete</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function hydrateForms() {
    if (state.data.goalKg) {
      const goal = kgToStonePounds(state.data.goalKg);
      document.getElementById("goalStones").value = goal.stones;
      document.getElementById("goalPounds").value = goal.pounds.toFixed(2);
    }
  }

  function bindEvents() {
    document.getElementById("themeToggle").addEventListener("click", () => {
      const next = (localStorage.getItem(THEME_KEY) || "dark") === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      render();
    });

    document.getElementById("goalForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const kg = stonesPoundsToKg(
        document.getElementById("goalStones").value,
        document.getElementById("goalPounds").value
      );

      if (!kg) {
        setMessage("Enter a valid goal weight.");
        return;
      }

      state.data.goalKg = kg;
      setMessage("Goal saved. Now keep the daily promise.");
      saveData();
      render();
    });

    document.getElementById("entryForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const date = document.getElementById("entryDate").value;
      const kg = stonesPoundsToKg(
        document.getElementById("entryStones").value,
        document.getElementById("entryPounds").value
      );

      if (!date || !kg) {
        setMessage("Enter a valid date and weight.");
        return;
      }

      upsertEntry(date, kg);
      saveData();
      render();
    });

    document.querySelectorAll("[data-range]").forEach((button) => {
      button.addEventListener("click", () => {
        state.range = button.dataset.range;
        render();
      });
    });

    document.querySelectorAll("[data-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        state.editingId = button.dataset.edit;
        render();
      });
    });

    document.querySelectorAll("[data-delete]").forEach((button) => {
      button.addEventListener("click", () => {
        state.data.entries = state.data.entries.filter((entry) => entry.id !== button.dataset.delete);
        setMessage("Entry deleted.");
        saveData();
        render();
      });
    });

    document.querySelectorAll("[data-cancel-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        state.editingId = null;
        render();
      });
    });

    document.querySelectorAll("[data-edit-id]").forEach((form) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const formData = new FormData(form);
        const kg = stonesPoundsToKg(formData.get("stones"), formData.get("pounds"));
        const date = formData.get("date");
        if (!date || !kg) return;

        state.data.entries = state.data.entries.filter((entry) => entry.id !== form.dataset.editId);
        upsertEntry(date, kg, "Entry updated.");
        state.editingId = null;
        saveData();
        render();
      });
    });
  }

  function upsertEntry(date, kg, successMessage) {
    const existing = state.data.entries.find((entry) => entry.date === date);

    if (existing) {
      if (kg < existing.kg) {
        existing.kg = kg;
        setMessage(successMessage || "Lower weight saved for that day.");
      } else {
        setMessage("That day already has a lower weight, so it stayed unchanged.");
      }
    } else {
      state.data.entries.push({ id: createId(), date, kg });
      setMessage(successMessage || "Weight logged. Honest effort, recorded.");
    }

    state.data.entries.sort((a, b) => a.date.localeCompare(b.date));
  }

  function setMessage(message) {
    state.message = message;
  }

  function drawChart() {
    const canvas = document.getElementById("weightChart");
    const ctx = canvas.getContext("2d");
    const entries = getVisibleEntries();
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    canvas.height = Math.floor(360 * dpr);
    ctx.scale(dpr, dpr);

    const width = canvas.width / dpr;
    const height = canvas.height / dpr;
    const pad = { top: 28, right: 22, bottom: 52, left: 58 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = getCss("--panel");
    ctx.fillRect(0, 0, width, height);

    if (!entries.length) {
      ctx.fillStyle = getCss("--muted");
      ctx.font = "16px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Log your first weight to begin the graph.", width / 2, height / 2);
      return;
    }

    const goalKg = state.data.goalKg;
    const values = entries.map((entry) => entry.kg).concat(Number.isFinite(goalKg) ? [goalKg] : []);
    const min = Math.min(...values) - 1;
    const max = Math.max(...values) + 1;
    const span = Math.max(1, max - min);

    const xFor = (index) => entries.length === 1 ? pad.left + plotWidth / 2 : pad.left + (index / (entries.length - 1)) * plotWidth;
    const yFor = (kg) => pad.top + ((max - kg) / span) * plotHeight;

    ctx.strokeStyle = getCss("--grid");
    ctx.lineWidth = 1;
    ctx.fillStyle = getCss("--muted");
    ctx.font = "12px Inter, system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let i = 0; i <= 4; i += 1) {
      const y = pad.top + (plotHeight / 4) * i;
      const kg = max - (span / 4) * i;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();
      ctx.fillText(kg.toFixed(1), pad.left - 10, y);
    }

    if (Number.isFinite(goalKg)) {
      const goalY = yFor(goalKg);
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = getCss("--goal");
      ctx.beginPath();
      ctx.moveTo(pad.left, goalY);
      ctx.lineTo(width - pad.right, goalY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = getCss("--goal");
      ctx.textAlign = "left";
      ctx.fillText("Goal", pad.left + 8, goalY - 12);
    }

    const gradient = ctx.createLinearGradient(pad.left, 0, width - pad.right, 0);
    gradient.addColorStop(0, getCss("--accent"));
    gradient.addColorStop(1, getCss("--accent-2"));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    entries.forEach((entry, index) => {
      const x = xFor(index);
      const y = yFor(entry.kg);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    entries.forEach((entry, index) => {
      const x = xFor(index);
      const y = yFor(entry.kg);
      ctx.fillStyle = getCss("--panel");
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    ctx.fillStyle = getCss("--muted");
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const labels = entries.length > 6
      ? entries.filter((_, index) => index === 0 || index === entries.length - 1 || index % Math.ceil(entries.length / 4) === 0)
      : entries;
    labels.forEach((entry) => {
      const index = entries.indexOf(entry);
      ctx.fillText(friendlyDate(entry.date).replace(",", ""), xFor(index), height - pad.bottom + 20);
    });
  }

  function getCss(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  window.addEventListener("resize", drawChart);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  render();
})();
