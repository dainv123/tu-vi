/**
 * Tam phương tứ chính highlight + tứ hóa bay (flies / mutagedPlaces).
 */

const MUTAGEN_ORDER = ["Lộc", "Quyền", "Khoa", "Kỵ"];

const MUTAGEN_CLASS = {
  Lộc: "mutagen-loc",
  Quyền: "mutagen-quyen",
  Khoa: "mutagen-khoa",
  Kỵ: "mutagen-ky",
};

/**
 * @param {object} astrolabe FunctionalAstrolabe
 * @param {string} palaceName
 * @returns {{ target: string, opposite: string, wealth: string, career: string } | null}
 */
export function getSurroundedNames(astrolabe, palaceName) {
  if (!astrolabe?.surroundedPalaces) return null;
  try {
    const s = astrolabe.surroundedPalaces(palaceName);
    if (!s?.target) return null;
    return {
      target: s.target.name,
      opposite: s.opposite?.name,
      wealth: s.wealth?.name,
      career: s.career?.name,
    };
  } catch {
    return null;
  }
}

/**
 * Apply / clear tam phương highlight classes on board cells.
 * @param {HTMLElement} boardEl
 * @param {{ target: string, opposite: string, wealth: string, career: string } | null} surrounded
 */
export function applyTamPhuongHighlight(boardEl, surrounded) {
  for (const cell of boardEl.querySelectorAll(".palace")) {
    cell.classList.remove(
      "is-focus",
      "is-tp-opposite",
      "is-tp-wealth",
      "is-tp-career",
      "is-tp-related"
    );
  }

  if (!surrounded) return;

  const byName = new Map();
  for (const cell of boardEl.querySelectorAll(".palace")) {
    byName.set(cell.dataset.palaceName, cell);
  }

  const mark = (name, className) => {
    const cell = byName.get(name);
    if (cell) {
      cell.classList.add(className, "is-tp-related");
    }
  };

  mark(surrounded.target, "is-focus");
  mark(surrounded.opposite, "is-tp-opposite");
  mark(surrounded.wealth, "is-tp-wealth");
  mark(surrounded.career, "is-tp-career");
}

/**
 * Clear fly destination highlights.
 * @param {HTMLElement} boardEl
 */
export function clearFlyHighlights(boardEl) {
  for (const cell of boardEl.querySelectorAll(".palace")) {
    cell.classList.remove("is-fly-from", "is-fly-to");
    delete cell.dataset.flyLabels;
  }
}

/**
 * @param {object} astrolabe FunctionalAstrolabe
 * @param {number} palaceIndex
 * @returns {{ from: string, stem: string, flights: Array<{ mutagen: string, to: string, self: boolean }> } | null}
 */
export function getFlightsFromPalace(astrolabe, palaceIndex) {
  const palace = astrolabe.palaces?.[palaceIndex];
  if (!palace) return null;

  const places = typeof palace.mutagedPlaces === "function" ? palace.mutagedPlaces() : [];
  const flights = [];

  for (let i = 0; i < MUTAGEN_ORDER.length; i += 1) {
    const mutagen = MUTAGEN_ORDER[i];
    const dest = places[i];
    if (!dest) continue;
    flights.push({
      mutagen,
      to: dest.name,
      self: dest.index === palace.index,
    });
  }

  return {
    from: palace.name,
    stem: palace.heavenlyStem,
    flights,
  };
}

/**
 * Highlight fly origin + destinations; return list for drawer.
 */
export function applyFlyHighlights(boardEl, flightInfo) {
  clearFlyHighlights(boardEl);
  if (!flightInfo) return;

  const byName = new Map();
  for (const cell of boardEl.querySelectorAll(".palace")) {
    byName.set(cell.dataset.palaceName, cell);
  }

  const origin = byName.get(flightInfo.from);
  if (origin) origin.classList.add("is-fly-from");

  const labelsByPalace = new Map();
  for (const flight of flightInfo.flights) {
    const cell = byName.get(flight.to);
    if (!cell) continue;
    cell.classList.add("is-fly-to");
    const list = labelsByPalace.get(flight.to) || [];
    list.push(flight.mutagen + (flight.self ? " (tự hóa)" : ""));
    labelsByPalace.set(flight.to, list);
  }

  for (const [name, labels] of labelsByPalace) {
    const cell = byName.get(name);
    if (cell) cell.dataset.flyLabels = labels.join(" · ");
  }
}

/**
 * Render flight summary into a panel.
 * @param {HTMLElement} panel
 * @param {ReturnType<typeof getFlightsFromPalace>} flightInfo
 */
export function renderFlightPanel(panel, flightInfo) {
  panel.replaceChildren();
  if (!flightInfo) {
    panel.hidden = true;
    return;
  }

  panel.hidden = false;
  const title = document.createElement("h3");
  title.textContent = `Tứ hóa bay — cung ${flightInfo.from} (can ${flightInfo.stem})`;
  panel.append(title);

  const list = document.createElement("ul");
  list.className = "flight-list";

  for (const flight of flightInfo.flights) {
    const li = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = `mutagen ${MUTAGEN_CLASS[flight.mutagen] || ""}`;
    badge.textContent = flight.mutagen;
    li.append(badge);
    li.append(
      document.createTextNode(
        ` → ${flight.to}${flight.self ? " (tự hóa)" : ""}`
      )
    );
    list.append(li);
  }

  if (flightInfo.flights.length === 0) {
    const empty = document.createElement("p");
    empty.className = "flight-empty";
    empty.textContent = "Can này không phát tứ hóa (âm can / không trong bộ hóa).";
    panel.append(empty);
  } else {
    panel.append(list);
  }
}

/**
 * Palace detail drawer content.
 * @param {HTMLElement} drawer
 * @param {object} palace JSON
 * @param {{ displayName?: string, surrounded?: object|null, flightInfo?: object|null }} extra
 */
export function renderPalaceDrawer(drawer, palace, extra = {}) {
  drawer.hidden = false;
  drawer.replaceChildren();

  const head = document.createElement("div");
  head.className = "drawer-head";
  const title = document.createElement("h3");
  title.textContent = extra.displayName || palace.name;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "btn btn-ghost btn-compact";
  close.textContent = "Đóng";
  close.dataset.action = "close-drawer";
  head.append(title, close);
  drawer.append(head);

  const summary = document.createElement("p");
  summary.className = "drawer-summary";
  summary.textContent = `${palace.heavenlyStem} ${palace.earthlyBranch} · Trường sinh: ${palace.changsheng12 || "—"} · Đại hạn ${palace.decadal?.range?.[0] ?? "?"}–${palace.decadal?.range?.[1] ?? "?"}`;
  drawer.append(summary);

  const sections = [
    ["Chính tinh", palace.majorStars],
    ["Phụ tinh", palace.minorStars],
    ["Tạp tinh", palace.adjectiveStars],
  ];

  for (const [label, stars] of sections) {
    const h = document.createElement("h4");
    h.textContent = label;
    drawer.append(h);
    const ul = document.createElement("ul");
    ul.className = "drawer-stars";
    if (!stars?.length) {
      const li = document.createElement("li");
      li.textContent = "—";
      ul.append(li);
    } else {
      for (const star of stars) {
        const li = document.createElement("li");
        let text = star.name;
        if (star.brightness) text += ` · ${star.brightness}`;
        if (star.mutagen) text += ` · hóa ${star.mutagen}`;
        li.textContent = text;
        ul.append(li);
      }
    }
    drawer.append(ul);
  }

  if (extra.surrounded) {
    const h = document.createElement("h4");
    h.textContent = "Tam phương tứ chính";
    drawer.append(h);
    const p = document.createElement("p");
    p.className = "drawer-summary";
    p.textContent = [
      `Gốc: ${extra.surrounded.target}`,
      `Đối cung: ${extra.surrounded.opposite}`,
      `Tài bạch phương: ${extra.surrounded.wealth}`,
      `Quan lộc phương: ${extra.surrounded.career}`,
    ].join(" · ");
    drawer.append(p);
  }

  if (extra.flightInfo) {
    const flyHost = document.createElement("div");
    flyHost.className = "drawer-flight";
    renderFlightPanel(flyHost, extra.flightInfo);
    drawer.append(flyHost);
  }

  if (palace.ages?.length) {
    const h = document.createElement("h4");
    h.textContent = "Tuổi tiểu hạn";
    drawer.append(h);
    const p = document.createElement("p");
    p.className = "drawer-summary";
    p.textContent = palace.ages.join(", ");
    drawer.append(p);
  }
}

export function hidePalaceDrawer(drawer) {
  drawer.hidden = true;
  drawer.replaceChildren();
}
