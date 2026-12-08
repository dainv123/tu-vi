/**
 * Tử Vi — static chart UI over iztro (pinned 2.6.5 via CDN UMD).
 */

const IZTRO_VERSION = "2.6.5";

/** Classic 4×4 board slots by earthly branch (S to E-ish web layout). */
const BRANCH_SLOT = {
  Tỵ: 0,
  Ngọ: 1,
  Mùi: 2,
  Thân: 3,
  Thìn: 4,
  Dậu: 7,
  Mão: 8,
  Tuất: 11,
  Dần: 12,
  Sửu: 13,
  Tý: 14,
  Hợi: 15,
};

const CENTER_SLOTS = new Set([5, 6, 9, 10]);

const form = document.getElementById("birth-form");
const formError = document.getElementById("form-error");
const chartSection = document.getElementById("la-so");
const chartSummary = document.getElementById("chart-summary");
const metaStrip = document.getElementById("meta-strip");
const palaceBoard = document.getElementById("palace-board");
const engineCredit = document.getElementById("engine-credit");
const birthDateInput = document.getElementById("birth-date");

function waitForIztro(timeoutMs = 8000) {
  if (globalThis.iztro?.astro) return Promise.resolve(globalThis.iztro);
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = () => {
      if (globalThis.iztro?.astro) {
        resolve(globalThis.iztro);
        return;
      }
      if (Date.now() - started > timeoutMs) {
        reject(new Error("Không tải được thư viện iztro."));
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

function formatSolarInput(value) {
  // HTML date is YYYY-MM-DD; iztro accepts YYYY-M-D.
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return `${y}-${m}-${d}`;
}

function setDefaultDate() {
  if (birthDateInput.value) return;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  birthDateInput.value = `${y}-${m}-${d}`;
}

function showError(message) {
  formError.hidden = !message;
  formError.textContent = message || "";
}

function metaItem(label, value) {
  const wrap = document.createElement("div");
  wrap.className = "meta-item";
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value;
  wrap.append(dt, dd);
  return wrap;
}

function renderMeta(chart) {
  metaStrip.replaceChildren(
    metaItem("Mệnh chủ", chart.soul),
    metaItem("Thân chủ", chart.body),
    metaItem("Cục", chart.fiveElementsClass),
    metaItem("Giờ", `${chart.time} (${chart.timeRange})`),
    metaItem("Can Chi", chart.chineseDate),
    metaItem("Âm lịch (iztro)", chart.lunarDate),
    metaItem("Chi Mệnh", chart.earthlyBranchOfSoulPalace),
    metaItem("Chi Thân", chart.earthlyBranchOfBodyPalace)
  );
}

function renderPalaceCell(palace, delayIndex, slot) {
  const cell = document.createElement("article");
  cell.className = `palace slot-${slot}`;
  if (palace.name === "Mệnh") cell.classList.add("is-menh");
  if (palace.isBodyPalace) cell.classList.add("is-than");
  cell.style.animationDelay = `${80 + delayIndex * 40}ms`;

  const name = document.createElement("h3");
  name.className = "palace-name";
  name.textContent = palace.name;

  const branch = document.createElement("p");
  branch.className = "palace-branch";
  branch.textContent = `${palace.heavenlyStem} ${palace.earthlyBranch}`;

  const flags = document.createElement("div");
  flags.className = "palace-flags";
  if (palace.name === "Mệnh") {
    const f = document.createElement("span");
    f.className = "flag";
    f.textContent = "Mệnh";
    flags.append(f);
  }
  if (palace.isBodyPalace) {
    const f = document.createElement("span");
    f.className = "flag flag-than";
    f.textContent = "Thân";
    flags.append(f);
  }
  if (palace.isOriginalPalace) {
    const f = document.createElement("span");
    f.className = "flag";
    f.textContent = "Lai nhân";
    flags.append(f);
  }

  const stars = document.createElement("ul");
  stars.className = "palace-stars";
  const majors = palace.majorStars || [];
  if (majors.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "—";
    empty.style.color = "var(--color-text-faint)";
    stars.append(empty);
  } else {
    for (const star of majors) {
      const li = document.createElement("li");
      li.append(document.createTextNode(star.name));
      if (star.brightness) {
        const b = document.createElement("span");
        b.className = "brightness";
        b.textContent = star.brightness;
        li.append(b);
      }
      stars.append(li);
    }
  }

  cell.append(name, branch, flags, stars);
  return cell;
}

function renderCenter(chart) {
  const center = document.createElement("div");
  center.className = "palace-center";
  center.style.animationDelay = "120ms";

  const title = document.createElement("h3");
  title.textContent = "Tử Vi";

  const line1 = document.createElement("p");
  line1.textContent = `${chart.gender} · ${chart.solarDate}`;

  const line2 = document.createElement("p");
  line2.textContent = `${chart.fiveElementsClass} · Mệnh ${chart.earthlyBranchOfSoulPalace}`;

  const line3 = document.createElement("p");
  line3.textContent = `Thân ${chart.earthlyBranchOfBodyPalace} · ${chart.zodiac}`;

  center.append(title, line1, line2, line3);
  return center;
}

function renderBoard(chart) {
  const byBranch = new Map(chart.palaces.map((p) => [p.earthlyBranch, p]));
  palaceBoard.replaceChildren();
  palaceBoard.append(renderCenter(chart));

  let delay = 0;
  for (const [branch, slot] of Object.entries(BRANCH_SLOT)) {
    if (CENTER_SLOTS.has(slot)) continue;
    const palace = byBranch.get(branch);
    if (!palace) continue;
    palaceBoard.append(renderPalaceCell(palace, delay, slot));
    delay += 1;
  }
}

function renderChart(chart) {
  chartSection.hidden = false;
  chartSummary.textContent = `${chart.gender} · dương ${chart.solarDate} · ${chart.lunarDate}`;
  renderMeta(chart);
  renderBoard(chart);
  engineCredit.textContent = `Theo iztro v${IZTRO_VERSION} · ${chart.copyright || "MIT"}`;
  chartSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function buildChart(solarDate, timeIndex, gender) {
  const iztro = await waitForIztro();
  const astrolabe = iztro.astro.bySolar(solarDate, timeIndex, gender, true, "vi-VN");
  return typeof astrolabe.toJSON === "function" ? astrolabe.toJSON() : astrolabe;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");

  const data = new FormData(form);
  const solarDate = formatSolarInput(String(data.get("birthDate") || ""));
  const timeIndex = Number(data.get("birthHour"));
  const gender = String(data.get("gender") || "");

  if (!solarDate) {
    showError("Chọn ngày sinh dương lịch.");
    return;
  }
  if (!Number.isInteger(timeIndex) || timeIndex < 0 || timeIndex > 12) {
    showError("Chọn giờ sinh theo địa chi.");
    return;
  }
  if (gender !== "Nam" && gender !== "Nữ") {
    showError("Chọn giới tính.");
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Đang lập…";

  try {
    const chart = await buildChart(solarDate, timeIndex, gender);
    renderChart(chart);
  } catch (err) {
    console.error(err);
    showError(err?.message || "Không lập được lá số. Thử lại.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Lập lá số";
  }
});

setDefaultDate();
