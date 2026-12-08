/**
 * 4×4 palace board — major / minor / adjective stars + tứ hóa + brightness.
 */

export const BRANCH_SLOT = {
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

export const CENTER_SLOTS = new Set([5, 6, 9, 10]);

/** Traditional Vietnamese tứ hóa short labels + CSS modifier. */
export const MUTAGEN_META = {
  Lộc: { short: "Lộc", className: "mutagen-loc" },
  Quyền: { short: "Quyền", className: "mutagen-quyen" },
  Khoa: { short: "Khoa", className: "mutagen-khoa" },
  Kỵ: { short: "Kỵ", className: "mutagen-ky" },
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null && text !== "") node.textContent = text;
  return node;
}

function appendStars(listEl, stars, layerClass) {
  for (const star of stars || []) {
    const li = el("li", `star star-${layerClass} star-type-${star.type || "other"}`);
    const name = el("span", "star-name", star.name);
    li.append(name);

    if (star.brightness) {
      li.append(el("span", "brightness", star.brightness));
    }

    if (star.mutagen && MUTAGEN_META[star.mutagen]) {
      const meta = MUTAGEN_META[star.mutagen];
      const badge = el("span", `mutagen ${meta.className}`, meta.short);
      badge.title = `Hóa ${star.mutagen}`;
      li.append(badge);
    }

    if (star.scope && star.scope !== "origin") {
      li.append(el("span", "star-scope", scopeLabel(star.scope)));
    }

    listEl.append(li);
  }
}

function scopeLabel(scope) {
  switch (scope) {
    case "decadal":
      return "ĐH";
    case "yearly":
      return "LN";
    case "monthly":
      return "LNg";
    case "daily":
      return "LJ";
    case "hourly":
      return "LT";
    default:
      return scope;
  }
}

/**
 * @param {object} palace JSON palace
 * @param {{ displayName?: string, horoscopeBadges?: Array<{kind:string,label:string}>, delayIndex?: number, slot: number }} opts
 */
export function renderPalaceCell(palace, opts) {
  const { displayName, horoscopeBadges = [], delayIndex = 0, slot } = opts;
  const cell = el("article", `palace slot-${slot}`);
  cell.dataset.palaceIndex = String(palace.index);
  cell.dataset.palaceName = palace.name;
  cell.dataset.branch = palace.earthlyBranch;
  cell.style.animationDelay = `${60 + delayIndex * 30}ms`;
  cell.tabIndex = 0;
  cell.setAttribute("role", "button");
  cell.setAttribute(
    "aria-label",
    `Cung ${displayName || palace.name}, ${palace.heavenlyStem} ${palace.earthlyBranch}`
  );

  if (palace.name === "Mệnh") cell.classList.add("is-menh");
  if (palace.isBodyPalace) cell.classList.add("is-than");
  if (palace.isOriginalPalace) cell.classList.add("is-lai-nhan");

  const head = el("div", "palace-head");
  const titleRow = el("div", "palace-title-row");
  titleRow.append(el("h3", "palace-name", displayName || palace.name));

  const stemBtn = el(
    "button",
    "palace-stem",
    `${palace.heavenlyStem}${palace.earthlyBranch}`
  );
  stemBtn.type = "button";
  stemBtn.title = "Xem tứ hóa bay từ can cung này";
  stemBtn.dataset.action = "fly";
  stemBtn.dataset.palaceIndex = String(palace.index);
  titleRow.append(stemBtn);
  head.append(titleRow);

  const flags = el("div", "palace-flags");
  if (palace.name === "Mệnh") flags.append(el("span", "flag", "Mệnh"));
  if (palace.isBodyPalace) flags.append(el("span", "flag flag-than", "Thân"));
  if (palace.isOriginalPalace) flags.append(el("span", "flag flag-lai", "Lai nhân"));
  for (const badge of horoscopeBadges) {
    flags.append(el("span", `flag flag-scope flag-${badge.kind}`, badge.label));
  }
  head.append(flags);

  const majors = el("ul", "palace-stars palace-stars-major");
  appendStars(majors, palace.majorStars, "major");
  if ((palace.majorStars || []).length === 0) {
    majors.append(el("li", "star star-empty", "—"));
  }

  const minors = el("ul", "palace-stars palace-stars-minor");
  appendStars(minors, palace.minorStars, "minor");

  const adjectives = el("ul", "palace-stars palace-stars-adj");
  appendStars(adjectives, palace.adjectiveStars, "adj");

  const foot = el("div", "palace-foot");
  const metaLeft = el("div", "palace-meta-left");
  if (palace.decadal?.range) {
    metaLeft.append(
      el("span", "palace-decadal", `${palace.decadal.range[0]}–${palace.decadal.range[1]}`)
    );
  }
  if (palace.changsheng12) {
    metaLeft.append(el("span", "palace-changsheng", palace.changsheng12));
  }
  const ages = el("span", "palace-ages", (palace.ages || []).slice(0, 5).join(" · "));
  foot.append(metaLeft, ages);

  cell.append(head, majors, minors, adjectives, foot);
  return cell;
}

export function renderCenter(chart, horoscopeSummary) {
  const center = el("div", "palace-center");
  center.style.animationDelay = "100ms";

  center.append(el("h3", null, "Tử Vi"));
  center.append(el("p", "center-line", `${chart.gender} · ${chart.solarDate}`));
  center.append(
    el(
      "p",
      "center-line",
      `${chart.fiveElementsClass} · Mệnh ${chart.earthlyBranchOfSoulPalace} · Thân ${chart.earthlyBranchOfBodyPalace}`
    )
  );
  center.append(el("p", "center-line muted", chart.chineseDate));
  center.append(el("p", "center-line muted", `${chart.zodiac} · ${chart.time}`));

  if (horoscopeSummary) {
    center.append(el("p", "center-line center-horoscope", horoscopeSummary));
  }

  return center;
}

/**
 * @param {HTMLElement} boardEl
 * @param {object} chart JSON
 * @param {{
 *   rearrange?: boolean,
 *   horoscope?: object|null,
 *   displayNames?: string[]|null,
 *   badgesByIndex?: Map<number, Array<{kind:string,label:string}>>
 * }} view
 */
export function renderBoard(boardEl, chart, view = {}) {
  const byBranch = new Map(chart.palaces.map((p) => [p.earthlyBranch, p]));
  boardEl.replaceChildren();
  boardEl.append(
    renderCenter(
      chart,
      view.horoscope
        ? `Luận ${view.horoscope.solarDate} · ĐH ${(view.horoscope.decadal && view.horoscope.decadal.heavenlyStem) || ""} ${(view.horoscope.decadal && view.horoscope.decadal.earthlyBranch) || ""} · LN ${(view.horoscope.yearly && view.horoscope.yearly.heavenlyStem) || ""} ${(view.horoscope.yearly && view.horoscope.yearly.earthlyBranch) || ""}`
        : null
    )
  );

  let delay = 0;
  for (const [branch, slot] of Object.entries(BRANCH_SLOT)) {
    if (CENTER_SLOTS.has(slot)) continue;
    const palace = byBranch.get(branch);
    if (!palace) continue;

    const displayName =
      view.rearrange && view.displayNames
        ? view.displayNames[palace.index] || palace.name
        : palace.name;

    const horoscopeBadges = view.badgesByIndex?.get(palace.index) || [];

    boardEl.append(
      renderPalaceCell(palace, {
        displayName,
        horoscopeBadges,
        delayIndex: delay,
        slot,
      })
    );
    delay += 1;
  }
}

export function metaItem(label, value) {
  const wrap = el("div", "meta-item");
  const dt = el("dt", null, label);
  const dd = el("dd", null, value);
  wrap.append(dt, dd);
  return wrap;
}

export function renderMeta(metaStrip, chart) {
  const menh = chart.palaces.find((p) => p.name === "Mệnh");
  const range = menh?.decadal?.range;
  metaStrip.replaceChildren(
    metaItem("Mệnh chủ", chart.soul),
    metaItem("Thân chủ", chart.body),
    metaItem("Cục", chart.fiveElementsClass),
    metaItem("Giờ", `${chart.time} (${chart.timeRange})`),
    metaItem("Can Chi", chart.chineseDate),
    metaItem("Âm lịch (iztro)", chart.lunarDate),
    metaItem("Chi Mệnh / Thân", `${chart.earthlyBranchOfSoulPalace} / ${chart.earthlyBranchOfBodyPalace}`),
    metaItem("Đại hạn Mệnh", range ? `${range[0]}–${range[1]} tuổi` : "—")
  );
}
