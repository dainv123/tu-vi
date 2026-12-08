# Tử Vi

Static Vietnamese **Tử Vi Đẩu Số** (Zi Wei Dou Shu) chart app for **Cloudflare** (no backend).

Birth form → 12-cung chart with chính / phụ / tạp tinh, tứ hóa, Mệnh / Thân / Cục, đại hạn · lưu niên, tam phương tứ chính. Engine: [`iztro`](https://github.com/SylarLong/iztro) **v2.6.5** (pinned).

## Stack

- Plain HTML / CSS / ESM JavaScript (`js/app.js`, `js/chart/*`, `js/url-state.js`)
- `iztro@2.6.5` via jsDelivr UMD in the browser; same pin in `package.json` for smoke tests
- Vietnamese UI (`vi-VN` locale from iztro)
- Shareable URL: `?date=&timeIndex=&gender=&fixLeap=`

## Local preview

```bash
npm install
npm run preview
# → http://localhost:4173
```

```bash
npm run smoke   # golden charts vs pinned iztro (includes 1997-07-20 nữ Tỵ)
```

## Cloudflare

Static root deploy via Workers assets (`wrangler.toml` → `[assets] directory = "."`).

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Deploy command | `npx wrangler deploy` or `npm run deploy` |
| App build | none (no bundler) |

```bash
npx wrangler deploy --dry-run
npm run deploy
```

## Accuracy notes

- Goldens live in [`tests/goldens.json`](tests/goldens.json) (docs sample, early/late 子时, Tết window, leap month).
- **Calendar caveat:** iztro uses the Chinese UTC+8 lunar convention. Vietnamese âm lịch (GMT+7) can differ on some days — the UI states this.
- Charts follow the iztro school; not a substitute for a thầy.

## Design

Tokens in `css/tokens.css` (landing-page-design / baseline-ui patterns + moonlit indigo + champagne brand). Distinct from Lịch Việt.
