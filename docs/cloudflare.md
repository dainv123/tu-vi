# Cloudflare deploy (Tử Vi)

Same recipe as Lịch Việt.

- `wrangler.toml` → `[assets] directory = "."`
- Deploy command: `npx wrangler deploy` (or `npm run deploy`)
- Do **not** rely on Pages-only `pages_build_output_dir` when the deploy command is `wrangler deploy`
- Local check: `npx wrangler deploy --dry-run`
