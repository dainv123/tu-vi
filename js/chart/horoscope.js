/**
 * Reading-date bar + Đại hạn / Lưu niên badges on palaces.
 */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null && text !== "") node.textContent = text;
  return node;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

export function todayHtmlDate() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function toIztroDateFromHtml(value) {
  const [y, m, d] = String(value).split("-").map(Number);
  if (!y || !m || !d) return null;
  return `${y}-${m}-${d}`;
}

export function shiftHtmlDate(htmlDate, { years = 0, months = 0, days = 0 } = {}) {
  const [y, m, d] = htmlDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (years) dt.setFullYear(dt.getFullYear() + years);
  if (months) dt.setMonth(dt.getMonth() + months);
  if (days) dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

/**
 * Build badges for each palace index from a horoscope JSON-ish object.
 * @returns {Map<number, Array<{kind:string,label:string}>>}
 */
export function buildHoroscopeBadges(horoscope) {
  const map = new Map();
  if (!horoscope) return map;

  const push = (index, kind, label) => {
    if (index == null || index < 0) return;
    const list = map.get(index) || [];
    list.push({ kind, label });
    map.set(index, list);
  };

  if (horoscope.decadal) {
    push(
      horoscope.decadal.index,
      "decadal",
      `ĐH ${horoscope.decadal.heavenlyStem}${horoscope.decadal.earthlyBranch}`
    );
  }
  if (horoscope.yearly) {
    push(
      horoscope.yearly.index,
      "yearly",
      `LN ${horoscope.yearly.heavenlyStem}${horoscope.yearly.earthlyBranch}`
    );
  }
  if (horoscope.age) {
    push(horoscope.age.index, "age", `TH ${horoscope.age.nominalAge}`);
  }

  return map;
}

/** Palace names as seen from đại hạn / lưu niên rotation when rearrange is on. */
export function displayNamesForScope(horoscope, scope = "yearly") {
  if (!horoscope) return null;
  const block = horoscope[scope];
  return block?.palaceNames || null;
}

/**
 * Merge lưu diệu (decadal/yearly stars) onto a chart JSON copy for display.
 * Does not mutate the natal chart object.
 */
export function chartWithHoroscopeStars(chart, horoscope) {
  if (!horoscope) return chart;

  const palaces = chart.palaces.map((p) => ({
    ...p,
    majorStars: [...(p.majorStars || [])],
    minorStars: [...(p.minorStars || [])],
    adjectiveStars: [...(p.adjectiveStars || [])],
  }));

  const addStars = (scopeStars, scope) => {
    if (!Array.isArray(scopeStars)) return;
    scopeStars.forEach((stars, index) => {
      if (!stars?.length || !palaces[index]) return;
      for (const star of stars) {
        const tagged = { ...star, scope: star.scope || scope };
        if (star.type === "major") palaces[index].majorStars.push(tagged);
        else if (
          star.type === "soft" ||
          star.type === "tough" ||
          star.type === "lucun" ||
          star.type === "tianma"
        ) {
          palaces[index].minorStars.push(tagged);
        } else {
          palaces[index].adjectiveStars.push(tagged);
        }
      }
    });
  };

  addStars(horoscope.decadal?.stars, "decadal");
  addStars(horoscope.yearly?.stars, "yearly");

  return { ...chart, palaces };
}

/**
 * Mount compact reading-context controls into a host element.
 * @param {HTMLElement} host
 * @param {{
 *   readingDate: string,
 *   rearrange: boolean,
 *   onChange: (next: { readingDate: string, rearrange: boolean }) => void
 * }} state
 */
export function renderHoroscopeBar(host, state) {
  host.replaceChildren();
  host.hidden = false;

  const title = el("div", "horoscope-bar-title");
  title.append(el("h3", null, "Ngày luận"));
  title.append(
    el(
      "p",
      null,
      "Đại hạn · Lưu niên theo ngày chọn. Mặc định hôm nay."
    )
  );
  host.append(title);

  const row = el("div", "horoscope-controls");

  const jumps = [
    { label: "−10 năm", years: -10 },
    { label: "−1 năm", years: -1 },
    { label: "−1 tháng", months: -1 },
    { label: "−1 ngày", days: -1 },
    { label: "+1 ngày", days: 1 },
    { label: "+1 tháng", months: 1 },
    { label: "+1 năm", years: 1 },
    { label: "+10 năm", years: 10 },
  ];

  for (const jump of jumps) {
    const btn = el("button", "btn btn-chip", jump.label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      state.onChange({
        readingDate: shiftHtmlDate(state.readingDate, jump),
        rearrange: state.rearrange,
      });
    });
    row.append(btn);
  }

  const dateLabel = el("label", "field field-inline");
  dateLabel.append(el("span", "field-label", "Ngày"));
  const dateInput = el("input", "field-input");
  dateInput.type = "date";
  dateInput.id = "reading-date";
  dateInput.value = state.readingDate;
  dateInput.addEventListener("change", () => {
    if (!dateInput.value) return;
    state.onChange({ readingDate: dateInput.value, rearrange: state.rearrange });
  });
  dateLabel.append(dateInput);
  row.append(dateLabel);

  const todayBtn = el("button", "btn btn-chip", "Hôm nay");
  todayBtn.type = "button";
  todayBtn.addEventListener("click", () => {
    state.onChange({ readingDate: todayHtmlDate(), rearrange: state.rearrange });
  });
  row.append(todayBtn);

  const rearrangeLabel = el("label", "check-option");
  const rearrangeInput = document.createElement("input");
  rearrangeInput.type = "checkbox";
  rearrangeInput.checked = state.rearrange;
  rearrangeInput.addEventListener("change", () => {
    state.onChange({ readingDate: state.readingDate, rearrange: rearrangeInput.checked });
  });
  rearrangeLabel.append(rearrangeInput, document.createTextNode(" Xếp cung theo lưu niên"));
  row.append(rearrangeLabel);

  host.append(row);

  const legend = el(
    "p",
    "horoscope-legend",
    "ĐH = đại hạn · LN = lưu niên · TH = tiểu hạn (tuổi danh). Click cung để xem tam phương tứ chính; click can chi để xem tứ hóa bay."
  );
  host.append(legend);
}
