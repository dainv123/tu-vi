/**
 * Golden + smoke checks against pinned iztro (CDN parity via npm).
 * Run: npm install && npm run smoke
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { astro, version } from "iztro";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PINNED = "2.6.5";
const goldensPath = join(__dirname, "..", "tests", "goldens.json");
const goldens = JSON.parse(readFileSync(goldensPath, "utf8"));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function sameArray(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

assert(String(version) === PINNED, `iztro version mismatch: got ${version}, want ${PINNED}`);
assert(Array.isArray(goldens) && goldens.length >= 11, "need ≥11 golden fixtures");

let passed = 0;

for (const fixture of goldens) {
  const { input, expect, id } = fixture;
  const chart = input.lunar
    ? astro.byLunar(
        input.lunar,
        input.time,
        input.gender,
        !!input.isLeap,
        input.fixLeap !== false,
        input.language || "vi-VN"
      )
    : astro.bySolar(
        input.solar,
        input.time,
        input.gender,
        input.fixLeap !== false,
        input.language || "vi-VN"
      );

  const j = chart.toJSON();
  const menh = j.palaces.find((p) => p.name === "Mệnh");
  const than = j.palaces.find((p) => p.isBodyPalace);

  assert(j.gender === expect.gender, `${id}: gender`);
  assert(j.solarDate === expect.solarDate, `${id}: solarDate`);
  assert(j.lunarDate === expect.lunarDate, `${id}: lunarDate`);
  assert(j.chineseDate === expect.chineseDate, `${id}: chineseDate`);
  assert(j.time === expect.time, `${id}: time`);
  assert(j.soul === expect.soul, `${id}: soul (mệnh chủ)`);
  assert(j.body === expect.body, `${id}: body (thân chủ)`);
  assert(j.fiveElementsClass === expect.fiveElementsClass, `${id}: cục`);
  assert(
    j.earthlyBranchOfSoulPalace === expect.earthlyBranchOfSoulPalace,
    `${id}: chi mệnh`
  );
  assert(
    j.earthlyBranchOfBodyPalace === expect.earthlyBranchOfBodyPalace,
    `${id}: chi thân`
  );
  assert(menh?.earthlyBranch === expect.menhBranch, `${id}: menh branch`);
  assert(
    sameArray(
      (menh?.majorStars || []).map((s) => s.name),
      expect.menhMajorStars
    ),
    `${id}: menh majors`
  );
  assert(than?.name === expect.thanName, `${id}: than palace`);
  assert(than?.earthlyBranch === expect.thanBranch, `${id}: than branch`);

  for (const [palaceName, majors] of Object.entries(expect.majorByPalace)) {
    const palace = j.palaces.find((p) => p.name === palaceName);
    assert(palace, `${id}: missing palace ${palaceName}`);
    assert(
      sameArray(
        (palace.majorStars || []).map((s) => s.name),
        majors
      ),
      `${id}: majors in ${palaceName}`
    );
  }

  if (expect.menhMutagens) {
    const got = (menh?.majorStars || [])
      .filter((s) => s.mutagen)
      .map((s) => ({ name: s.name, mutagen: s.mutagen }));
    assert(sameArray(got, expect.menhMutagens), `${id}: menh mutagens`);
  }

  if (expect.menhDecadalRange) {
    assert(
      sameArray(menh?.decadal?.range, expect.menhDecadalRange),
      `${id}: menh decadal range`
    );
  }

  passed += 1;
}

// Edge sanity: late 子时 ≠ early 子时 on same civil date
const early = goldens.find((g) => g.id === "early-zi");
const late = goldens.find((g) => g.id === "late-zi");
assert(early && late, "missing early/late zi fixtures");
assert(
  early.expect.menhMajorStars.join() !== late.expect.menhMajorStars.join(),
  "early/late zi should differ in mệnh majors"
);

const leap = goldens.find((g) => g.id === "leap-lunar");
assert(leap?.input?.isLeap === true, "leap-lunar must set isLeap");
assert(
  String(leap.expect.lunarDate).toLowerCase().includes("nhuận"),
  "leap fixture lunarDate should mention nhuận"
);

console.log("smoke ok", {
  iztro: version,
  fixtures: passed,
  ids: goldens.map((g) => g.id),
});
