/**
 * Shareable chart query: date, timeIndex, gender, fixLeap.
 */

const PARAMS = ["date", "timeIndex", "gender", "fixLeap"];

/**
 * @returns {{ date: string|null, timeIndex: number|null, gender: string|null, fixLeap: boolean|null, hasChartParams: boolean }}
 */
export function readUrlState() {
  const q = new URLSearchParams(window.location.search);
  const date = q.get("date");
  const timeRaw = q.get("timeIndex");
  const genderRaw = q.get("gender");
  const fixLeapRaw = q.get("fixLeap");

  let timeIndex = null;
  if (timeRaw !== null && timeRaw !== "") {
    const n = Number(timeRaw);
    if (Number.isInteger(n) && n >= 0 && n <= 12) timeIndex = n;
  }

  let gender = null;
  if (genderRaw === "Nam" || genderRaw === "Nữ" || genderRaw === "male" || genderRaw === "female") {
    gender = genderRaw === "male" ? "Nam" : genderRaw === "female" ? "Nữ" : genderRaw;
  }

  let fixLeap = null;
  if (fixLeapRaw === "0" || fixLeapRaw === "false") fixLeap = false;
  else if (fixLeapRaw === "1" || fixLeapRaw === "true") fixLeap = true;

  const hasChartParams = Boolean(date && timeIndex !== null && gender);

  return { date, timeIndex, gender, fixLeap, hasChartParams };
}

/**
 * @param {{ date: string, timeIndex: number, gender: string, fixLeap: boolean }} state
 */
export function writeUrlState(state) {
  const url = new URL(window.location.href);
  url.searchParams.set("date", state.date);
  url.searchParams.set("timeIndex", String(state.timeIndex));
  url.searchParams.set("gender", state.gender);
  url.searchParams.set("fixLeap", state.fixLeap ? "1" : "0");

  // Drop unknown legacy keys we don't own; keep other params untouched except ours.
  for (const key of [...url.searchParams.keys()]) {
    if (!PARAMS.includes(key) && ["view", "includePatterns"].includes(key)) {
      url.searchParams.delete(key);
    }
  }

  const next = `${url.pathname}${url.search}${url.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== current) {
    history.replaceState(null, "", next);
  }
}

/** HTML date input expects YYYY-MM-DD. */
export function toHtmlDate(value) {
  if (!value) return "";
  const m = String(value).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return "";
  return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}

/** iztro accepts YYYY-M-D. */
export function toIztroDate(value) {
  const [y, m, d] = String(value).split("-").map(Number);
  if (!y || !m || !d) return null;
  return `${y}-${m}-${d}`;
}
