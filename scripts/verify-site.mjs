import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const srcDir = path.join(root, 'src');

const errors = [];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// 1. Required dist artifacts
const requiredDist = [
  'index.html',
  'benchmarks/index.html',
  'docs/index.html',
  '404.html',
  'install.sh',
  'favicon.svg',
  'logo.svg',
  'logo.png',
  'apple-touch-icon.png',
  'robots.txt',
  'llms.txt',
  'sitemap-index.xml',
  'og-image.png',
  '_headers',
];

for (const rel of requiredDist) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required dist artifact: dist/${rel}`);
  }
}

// 1b. Verify Cloudflare security headers file
const headersPath = path.join(distDir, '_headers');
if (fs.existsSync(headersPath)) {
  const headers = fs.readFileSync(headersPath, 'utf8');
  if (!headers.includes('Content-Security-Policy:') || !headers.includes('X-Frame-Options: DENY')) {
    errors.push('dist/_headers missing required Content-Security-Policy or X-Frame-Options: DENY header');
  }
}

// 2. Executable sanity & lint checks for dist/install.sh
const installScript = path.join(distDir, 'install.sh');
if (fs.existsSync(installScript)) {
  const scriptSrc = fs.readFileSync(installScript, 'utf8');
  if (/^\s*[^#]*"\$\{AUTH_ARGS\[@\]\}"/m.test(scriptSrc) || /"\$\{auth_args\[@\]\}"/.test(scriptSrc) && !/\$\{auth_args\[@\]\+"/.test(scriptSrc)) {
    errors.push('dist/install.sh contains an unguarded empty-array expansion incompatible with bash 3.2 set -u');
  }
  if (!scriptSrc.includes('main "$@"')) {
    errors.push('dist/install.sh must wrap runtime logic in main() and invoke main "$@" at EOF');
  }

  try {
    execFileSync('bash', ['-n', installScript], { encoding: 'utf8' });
  } catch (err) {
    errors.push(`dist/install.sh failed bash -n: ${err.message}`);
  }

  try {
    execFileSync('shellcheck', [installScript], { encoding: 'utf8' });
  } catch (err) {
    if (err.code !== 'ENOENT') {
      errors.push(`dist/install.sh failed shellcheck: ${err.stdout || err.message}`);
    }
  }

  const dryCases = [
    { args: ['--dry-run'], expects: ['repo: oneshell-sh/osh', 'version: latest', 'resolved at install time'] },
    { args: ['--version', 'v0.1.0', '--dry-run'], expects: ['repo: oneshell-sh/osh', 'version: v0.1.0', 'osh-v0.1.0-'] },
    { args: ['--uninstall', '--dry-run'], expects: ['mode: uninstall (dry-run)'] },
  ];

  for (const tc of dryCases) {
    try {
      const out = execFileSync('bash', [installScript, ...tc.args], { encoding: 'utf8' });
      for (const expected of tc.expects) {
        if (!out.includes(expected)) {
          errors.push(`install.sh ${tc.args.join(' ')} missing "${expected}":\n${out}`);
        }
      }
    } catch (err) {
      errors.push(`dist/install.sh ${tc.args.join(' ')} failed: ${err.message}`);
    }
  }
}

// 3. Check internal links, anchors, CSP inline module scripts, and prose hygiene in dist/*.html
const htmlFiles = walk(distDir).filter((f) => f.endsWith('.html'));
const hrefRe = /(?:href|src)="([^"]+)"/g;
const idRe = /\bid="([^"]+)"/g;
const inlineModuleScriptRe = /<script\b(?=[^>]*\btype="module")(?![^>]*\bsrc=)[^>]*>/gi;

const idsByFile = new Map();
for (const htmlFile of htmlFiles) {
  const html = fs.readFileSync(htmlFile, 'utf8');
  const ids = new Set();
  let idMatch;
  while ((idMatch = idRe.exec(html)) !== null) {
    ids.add(idMatch[1]);
  }
  idsByFile.set(htmlFile, ids);
}

function resolveHtmlTarget(cleanPath, currentFile) {
  if (!cleanPath) return currentFile;
  if (!cleanPath.startsWith('/')) return null;
  const rel = cleanPath.slice(1);
  if (rel === '') return path.join(distDir, 'index.html');
  const direct = path.join(distDir, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;
  const nestedIndex = path.join(direct, 'index.html');
  if (fs.existsSync(nestedIndex)) return nestedIndex;
  const withHtml = `${direct}.html`;
  if (fs.existsSync(withHtml)) return withHtml;
  return null;
}

for (const htmlFile of htmlFiles) {
  const html = fs.readFileSync(htmlFile, 'utf8');
  const relFile = path.relative(root, htmlFile);

  let scriptMatch;
  while ((scriptMatch = inlineModuleScriptRe.exec(html)) !== null) {
    errors.push(`Inline module script breaks strict script-src 'self' CSP in ${relFile}: ${scriptMatch[0]}`);
  }

  let match;
  while ((match = hrefRe.exec(html)) !== null) {
    const ref = match[1];
    if (
      ref.startsWith('http://') ||
      ref.startsWith('https://') ||
      ref.startsWith('mailto:') ||
      ref.startsWith('data:')
    ) {
      continue;
    }
    const [beforeHash, fragment] = ref.split('#');
    const clean = beforeHash.split('?')[0];
    const resolved = resolveHtmlTarget(clean, htmlFile);
    if (!resolved) {
      errors.push(`Broken internal reference in ${relFile}: ${ref}`);
      continue;
    }
    if (fragment && resolved.endsWith('.html')) {
      const targetIds = idsByFile.get(resolved);
      if (!targetIds || !targetIds.has(fragment)) {
        errors.push(`Broken internal anchor in ${relFile}: ${ref}`);
      }
    }
  }

  // Strip script/style blocks for prose hygiene checks
  const bodyOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');

  if (bodyOnly.includes('\u2014')) {
    errors.push(`Forbidden em-dash in rendered HTML: ${relFile}`);
  }
  if (bodyOnly.includes(' \u2013 ')) {
    errors.push(`Forbidden spaced en-dash in rendered HTML: ${relFile}`);
  }
}

// 4. Sitemap trailing-slash check
const sitemapPath = path.join(distDir, 'sitemap-0.xml');
if (fs.existsSync(sitemapPath)) {
  const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
  if (sitemapXml.includes('/docs/</loc>') || sitemapXml.includes('/benchmarks/</loc>')) {
    errors.push('dist/sitemap-0.xml contains trailing-slash URLs that conflict with canonical URLs');
  }
  if (!sitemapXml.includes('https://oneshell.sh/docs</loc>') || !sitemapXml.includes('https://oneshell.sh/benchmarks</loc>')) {
    errors.push('dist/sitemap-0.xml missing expected non-trailing-slash URLs (/docs, /benchmarks)');
  }
}

// 5. Cross-file consistency check between public/llms.txt and src/data/benchmarks.ts
const llmsPath = path.join(root, 'public', 'llms.txt');
const benchSrcPath = path.join(srcDir, 'data', 'benchmarks.ts');
if (fs.existsSync(llmsPath) && fs.existsSync(benchSrcPath)) {
  const llms = fs.readFileSync(llmsPath, 'utf8');
  const benchSrc = fs.readFileSync(benchSrcPath, 'utf8');
  const p10kBlock = benchSrc.match(/plugin:\s*'Powerlevel10k'[\s\S]{0,200}/);
  if (!p10kBlock || !p10kBlock[0].includes("oshWarm: '3.95 ms'") || !p10kBlock[0].includes("nativeMs: '3.82 ms'")) {
    errors.push('Unexpected Powerlevel10k numbers in src/data/benchmarks.ts; update verify-site.mjs and llms.txt together');
  }
  for (const snippet of [
    'Keep your dotfiles. Lose the lag.',
    'osh zsh vs zsh 5.9.3',
    'Function calls (50k): 2.75 ms vs 354.0 ms (129x faster)',
    'Powerlevel10k (source load): osh zsh 3.95 ms vs zsh 5.9.3 3.82 ms (0.1 ms slower)',
    'https://oneshell.sh/benchmarks',
  ]) {
    if (!llms.includes(snippet)) {
      errors.push(`public/llms.txt missing expected synced entry: "${snippet}"`);
    }
  }
}

// 6. Source hygiene checks (LOC cap, transition: all, forbidden prose patterns)
const srcFiles = walk(srcDir).filter((f) => /\.(astro|ts|css|js|mjs)$/.test(f));
const slopTerms = [
  /\bseamless(?:ly)?\b/i,
  /\belevate\b/i,
  /\breimagined\b/i,
  /\bdelve\b/i,
  /\bshowcase\b/i,
  /\blandscape\b/i,
  /\bvibrant\b/i,
  /\bboasts\b/i,
  /\bserves as\b/i,
  /\bstands as\b/i,
  /\bnot just\b/i,
];

for (const srcFile of srcFiles) {
  const content = fs.readFileSync(srcFile, 'utf8');
  const relFile = path.relative(root, srcFile);
  const lines = content.split('\n').length;
  if (lines > 750) {
    errors.push(`Source file exceeds 750 LOC cap (${lines}): ${relFile}`);
  }
  if (/transition\s*:\s*all\b/.test(content)) {
    errors.push(`Forbidden 'transition: all' in ${relFile}`);
  }
  if (content.includes('\u2014')) {
    errors.push(`Forbidden em-dash in ${relFile}`);
  }
  if (content.includes(' \u2013 ')) {
    errors.push(`Forbidden spaced en-dash in ${relFile}`);
  }
  for (const re of slopTerms) {
    const m = content.match(re);
    if (m) {
      errors.push(`Forbidden copy term "${m[0]}" in ${relFile}`);
    }
  }
  if (/\b(?:eyebrow|kicker)\b/i.test(content)) {
    errors.push(`Forbidden eyebrow/kicker pattern in ${relFile}`);
  }
}

if (errors.length > 0) {
  console.error(`verify-site failed with ${errors.length} error(s):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `verify-site passed: ${htmlFiles.length} HTML pages, ${srcFiles.length} source files, zero inline module scripts, anchors/sitemap/llms/install.sh OK.`
);
