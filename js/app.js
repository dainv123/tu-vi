/**
 * Tử Vi — static chart UI over iztro (pinned 2.6.5 via CDN UMD).
 */

import { readUrlState, writeUrlState, toHtmlDate, toIztroDate } from "./url-state.js";
import { renderBoard, renderMeta } from "./chart/board.js";
import {
  todayHtmlDate,
  toIztroDateFromHtml,
  renderHoroscopeBar,
  buildHoroscopeBadges,
  displayNamesForScope,
  chartWithHoroscopeStars,
} from "./chart/horoscope.js";
import {
  getSurroundedNames,
  applyTamPhuongHighlight,
  getFlightsFromPalace,
  applyFlyHighlights,
  clearFlyHighlights,
  renderFlightPanel,
  renderPalaceDrawer,
  hidePalaceDrawer,
} from "./chart/flying.js";

const IZTRO_VERSION = "2.6.5";

const form = document.getElementById("birth-form");
const formError = document.getElementById("form-error");
const chartSection = document.getElementById("la-so");
const chartSummary = document.getElementById("chart-summary");
const metaStrip = document.getElementById("meta-strip");
const palaceBoard = document.getElementById("palace-board");
const engineCredit = document.getElementById("engine-credit");
const birthDateInput = document.getElementById("birth-date");
const birthHourInput = document.getElementById("birth-hour");
const fixLeapInput = document.getElementById("fix-leap");
const horoscopeBar = document.getElementById("horoscope-bar");
const flightPanel = document.getElementById("flight-panel");
const palaceDrawer = document.getElementById("palace-drawer");
const shareUrlEl = document.getElementById("share-url");

/** @type {{ astrolabe: object, chart: object, readingDate: string, rearrange: boolean, focusName: string|null, flyIndex: number|null } | null} */
let session = null;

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

function showError(message) {
  formError.hidden = !message;
  formError.textContent = message || "";
}

function setDefaultDate() {
  if (birthDateInput.value) return;
  birthDateInput.value = todayHtmlDate();
}

function genderFromForm() {
  const checked = form.querySelector('input[name="gender"]:checked');
  return checked ? checked.value : "";
}

function readFormState() {
  return {
    date: birthDateInput.value,
    timeIndex: Number(birthHourInput.value),
    gender: genderFromForm(),
    fixLeap: Boolean(fixLeapInput?.checked),
  };
}

function applyFormState(state) {
  if (state.date) birthDateInput.value = toHtmlDate(state.date) || state.date;
  if (state.timeIndex !== null && state.timeIndex !== undefined) {
    birthHourInput.value = String(state.timeIndex);
  }
  if (state.gender) {
    const radio = form.querySelector(`input[name="gender"][value="${state.gender}"]`);
    if (radio) radio.checked = true;
  }
  if (fixLeapInput && state.fixLeap !== null && state.fixLeap !== undefined) {
    fixLeapInput.checked = Boolean(state.fixLeap);
  }
}

function updateShareUrl(state) {
  if (!shareUrlEl) return;
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("date", state.date);
  url.searchParams.set("timeIndex", String(state.timeIndex));
  url.searchParams.set("gender", state.gender);
  url.searchParams.set("fixLeap", state.fixLeap ? "1" : "0");
  shareUrlEl.textContent = url.toString();
  shareUrlEl.href = url.toString();
}

async function buildAstrolabe(solarDate, timeIndex, gender, fixLeap) {
  const iztro = await waitForIztro();
  return iztro.astro.bySolar(solarDate, timeIndex, gender, fixLeap, "vi-VN");
}

function computeHoroscope(astrolabe, readingHtmlDate) {
  const iztroDate = toIztroDateFromHtml(readingHtmlDate);
  if (!iztroDate) return null;
  const h = astrolabe.horoscope(iztroDate);
  return typeof h.toJSON === "function" ? h.toJSON() : h;
}

function refreshBoard() {
  if (!session) return;

  const horoscope = computeHoroscope(session.astrolabe, session.readingDate);
  let viewChart = chartWithHoroscopeStars(session.chart, horoscope);

  const badgesByIndex = buildHoroscopeBadges(horoscope);
  const displayNames = session.rearrange
    ? displayNamesForScope(horoscope, "yearly")
    : null;

  renderBoard(palaceBoard, viewChart, {
    rearrange: session.rearrange,
    horoscope,
    displayNames,
    badgesByIndex,
  });

  if (session.focusName) {
    const surrounded = getSurroundedNames(session.astrolabe, session.focusName);
    applyTamPhuongHighlight(palaceBoard, surrounded);
  }

  if (session.flyIndex != null) {
    const flightInfo = getFlightsFromPalace(session.astrolabe, session.flyIndex);
    applyFlyHighlights(palaceBoard, flightInfo);
    renderFlightPanel(flightPanel, flightInfo);
  } else {
    clearFlyHighlights(palaceBoard);
    renderFlightPanel(flightPanel, null);
  }

  renderHoroscopeBar(horoscopeBar, {
    readingDate: session.readingDate,
    rearrange: session.rearrange,
    onChange: ({ readingDate, rearrange }) => {
      session.readingDate = readingDate;
      session.rearrange = rearrange;
      refreshBoard();
    },
  });
}

function openDrawerForPalace(palaceIndex) {
  if (!session) return;
  const palace = session.chart.palaces[palaceIndex];
  if (!palace) return;

  session.focusName = palace.name;
  const surrounded = getSurroundedNames(session.astrolabe, palace.name);
  applyTamPhuongHighlight(palaceBoard, surrounded);

  const horoscope = computeHoroscope(session.astrolabe, session.readingDate);
  const displayNames = session.rearrange
    ? displayNamesForScope(horoscope, "yearly")
    : null;

  renderPalaceDrawer(palaceDrawer, palace, {
    displayName: displayNames?.[palace.index] || palace.name,
    surrounded,
    flightInfo:
      session.flyIndex === palaceIndex
        ? getFlightsFromPalace(session.astrolabe, palaceIndex)
        : null,
  });
}

function renderChartSession(astrolabe, formState) {
  const chart = typeof astrolabe.toJSON === "function" ? astrolabe.toJSON() : astrolabe;

  session = {
    astrolabe,
    chart,
    readingDate: todayHtmlDate(),
    rearrange: false,
    focusName: "Mệnh",
    flyIndex: null,
  };

  chartSection.hidden = false;
  chartSummary.textContent = `${chart.gender} · dương ${chart.solarDate} · ${chart.lunarDate}`;
  renderMeta(metaStrip, chart);
  engineCredit.textContent = `Theo iztro v${IZTRO_VERSION} · ${chart.copyright || "MIT"}`;
  updateShareUrl(formState);
  refreshBoard();

  // Default focus Mệnh so tam phương is visible immediately.
  openDrawerForPalace(chart.palaces.find((p) => p.name === "Mệnh")?.index ?? 0);
  chartSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function runChartFromForm({ scroll = true } = {}) {
  showError("");
  const state = readFormState();
  const solarDate = toIztroDate(state.date);

  if (!solarDate) {
    showError("Chọn ngày sinh dương lịch.");
    return;
  }
  if (!Number.isInteger(state.timeIndex) || state.timeIndex < 0 || state.timeIndex > 12) {
    showError("Chọn giờ sinh theo địa chi.");
    return;
  }
  if (state.gender !== "Nam" && state.gender !== "Nữ") {
    showError("Chọn giới tính.");
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Đang lập…";

  try {
    const astrolabe = await buildAstrolabe(
      solarDate,
      state.timeIndex,
      state.gender,
      state.fixLeap
    );
    writeUrlState({
      date: toHtmlDate(state.date),
      timeIndex: state.timeIndex,
      gender: state.gender,
      fixLeap: state.fixLeap,
    });
    renderChartSession(astrolabe, {
      date: toHtmlDate(state.date),
      timeIndex: state.timeIndex,
      gender: state.gender,
      fixLeap: state.fixLeap,
    });
    if (!scroll) {
      // keep position when loaded from URL
    }
  } catch (err) {
    console.error(err);
    showError(err?.message || "Không lập được lá số. Thử lại.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Lập lá số";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  await runChartFromForm();
});

palaceBoard.addEventListener("click", (event) => {
  if (!session) return;
  const target = event.target;
  if (!(target instanceof Element)) return;

  if (target.closest('[data-action="fly"]')) {
    const btn = target.closest('[data-action="fly"]');
    const index = Number(btn.dataset.palaceIndex);
    session.flyIndex = index;
    const flightInfo = getFlightsFromPalace(session.astrolabe, index);
    applyFlyHighlights(palaceBoard, flightInfo);
    renderFlightPanel(flightPanel, flightInfo);
    openDrawerForPalace(index);
    event.stopPropagation();
    return;
  }

  const cell = target.closest(".palace");
  if (!cell) return;
  const index = Number(cell.dataset.palaceIndex);
  if (Number.isInteger(index)) openDrawerForPalace(index);
});

palaceBoard.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const cell = event.target.closest?.(".palace");
  if (!cell || !session) return;
  event.preventDefault();
  const index = Number(cell.dataset.palaceIndex);
  if (Number.isInteger(index)) openDrawerForPalace(index);
});

palaceDrawer.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('[data-action="close-drawer"]')) {
    hidePalaceDrawer(palaceDrawer);
  }
});

document.getElementById("copy-share")?.addEventListener("click", async () => {
  if (!shareUrlEl?.href) return;
  try {
    await navigator.clipboard.writeText(shareUrlEl.href);
    const btn = document.getElementById("copy-share");
    const prev = btn.textContent;
    btn.textContent = "Đã chép";
    setTimeout(() => {
      btn.textContent = prev;
    }, 1200);
  } catch {
    showError("Không chép được URL — hãy chọn và sao chép thủ công.");
  }
});

// Boot: defaults + optional URL auto-generate
setDefaultDate();
const urlState = readUrlState();
if (urlState.hasChartParams) {
  applyFormState({
    date: urlState.date,
    timeIndex: urlState.timeIndex,
    gender: urlState.gender,
    fixLeap: urlState.fixLeap ?? true,
  });
  runChartFromForm({ scroll: false });
} else if (urlState.fixLeap !== null && fixLeapInput) {
  fixLeapInput.checked = urlState.fixLeap;
}
