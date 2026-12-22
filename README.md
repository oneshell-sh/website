# OneShell Website

Marketing, docs, and benchmark site for [oneshell.sh](https://oneshell.sh).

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

`scripts/verify-site.mjs` validates required dist artifacts, CSP and `_headers`, `install.sh` syntax and dry-run behavior, internal links and anchors, sitemap URLs, `public/llms.txt` sync against `src/data/benchmarks.ts`, and source hygiene rules (750-line cap, no `transition: all`, no em-dashes, no banned copy terms).

## Key Paths

| Path | Purpose |
| --- | --- |
| `src/data/benchmarks.ts` | Benchmark timings, speedup ratios, and methodology notes |
| `src/data/compatibility.ts` | Suite pass rates, Zsh module list, and Bash parity items |
| `src/styles/tokens.css` | Color palette, typography, spacing, and motion tokens |
| `public/install.sh` | Installer script served at `/install.sh` |
| `public/setup.md` | Agent setup runbook served at `/setup.md` |
