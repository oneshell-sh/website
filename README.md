# OneShell Website

Marketing, docs, benchmarks, blog, and GEO endpoints for [oneshell.sh](https://oneshell.sh).

## Stack

- [Astro 5](https://astro.build) static output (`trailingSlash: 'never'`, `@astrojs/sitemap`)
- Deployed to Cloudflare Workers static assets via `cf` (`cloudflare.config.ts`)
- Plain CSS custom properties and vanilla TypeScript with strict `script-src 'self'` CSP (`public/_headers`)

## Development

```bash
bun install
bun run dev
```

## Verification

```bash
bun run check && bun run build && bun run verify
```

`scripts/verify-site.mjs` validates required dist artifacts, CSP and `_headers`, `install.sh` syntax and dry-run behavior, internal links and anchors, sitemap URLs, generated `/llms.txt` sync against `src/data/*`, and source hygiene rules (750-line cap, no `transition: all`, no em-dashes, no banned copy terms). It also runs `scripts/verify-seo.mjs` for canonical URLs, title and description lengths, single `<h1>`, Schema.org JSON-LD parsing, `FAQPage`, `Dataset`, `BlogPosting`, RSS 2.0, `llms-full.txt`, and blog/FAQ prose hygiene.

## Deployment

Pushes to `main` (and manual `workflow_dispatch` runs) deploy automatically via `.github/workflows/deploy.yml` after passing `shellcheck`, `check`, `build`, and `verify`, then notify IndexNow.

Configure these GitHub Actions repository secrets before enabling automatic deploys:

- `CLOUDFLARE_API_TOKEN` (required): Cloudflare API token with Workers Scripts Edit and Zone Workers Routes Edit for `oneshell.sh`
- `CLOUDFLARE_ACCOUNT_ID` (optional): Cloudflare account ID

Manual local fallback:

```bash
bun run deploy
```

## Key Paths

| Path | Purpose |
| --- | --- |
| `src/data/benchmarks.ts` | Benchmark timings, speedup ratios, and methodology notes |
| `src/data/compatibility.ts` | Suite pass rates, Zsh module list, and Bash parity items |
| `src/data/faq.ts` | Canonical FAQ entries rendered on `/docs#faq` and `FAQPage` JSON-LD |
| `src/data/seo.ts` | Shared Schema.org JSON-LD builders and canonical URL helpers |
| `src/content/blog/` | Markdown technical blog posts (Astro 5 Content Layer) |
| `src/pages/blog/` | Blog index and article pages |
| `src/pages/rss.xml.ts` | RSS 2.0 feed endpoint |
| `src/pages/llms.txt.ts` | Concise GEO summary endpoint generated from `src/data/*` |
| `src/pages/llms-full.txt.ts` | Full plain-text GEO corpus including benchmarks, FAQ, and posts |
| `scripts/verify-seo.mjs` | SEO, GEO, RSS, sitemap, IndexNow, GSC dry-run, and blog/FAQ hygiene gate |
| `scripts/submit-indexnow.mjs` | Verifies live key file and submits sitemap URLs to IndexNow (runs in `deploy`) |
| `scripts/submit-gsc.mjs` | Submits `sitemap-index.xml` to Google Search Console API (`bun run gsc`) |
| `scripts/verify-invariants.mjs` | Hero UX, CSS scoping, classic script, and `../osh` mirror gates |
| `scripts/generate-og.mjs` | Generates `1200x630` PNG OG cards into `public/og/` via `rsvg-convert` |
| `src/styles/tokens.css` | Color palette, typography, spacing, and motion tokens |
| `public/install.sh` | Installer script served at `/install.sh` |
| `public/setup.md` | Agent setup runbook served at `/setup.md` |
