# Tử Vi

Static Vietnamese **Tử Vi Đẩu Số** (Zi Wei Dou Shu) chart app for **Cloudflare** (no backend).

Birth form → 12-cung chart with main stars, Mệnh / Thân / Cục. Engine: [`iztro`](https://github.com/SylarLong/iztro) **v2.6.5** (pinned).

## Stack

- Plain HTML / CSS / ESM JavaScript
- `iztro@2.6.5` via jsDelivr UMD in the browser; same pin in `package.json` for smoke tests
- Vietnamese UI (`vi-VN` locale from iztro)

## Local preview

```bash
npm install
npm run preview
# → http://localhost:4173
```

```bash
npm run smoke   # 10 golden charts vs pinned iztro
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
