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
  'docs/index.html',
  'architecture/index.html',
  '404.html',
  'install.sh',
  'favicon.svg',
  'robots.txt',
  'llms.txt',
  'sitemap-index.xml',
  'og-image.png',
];

for (const rel of requiredDist) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required dist artifact: dist/${rel}`);
  }
}

// 2. Executable sanity check for dist/install.sh
const installScript = path.join(distDir, 'install.sh');
if (fs.existsSync(installScript)) {
  try {
    const dryRun = execFileSync('bash', [installScript, '--version', 'v0.1.0', '--dry-run'], {
      encoding: 'utf8',
    });
    if (!dryRun.includes('repo: oneshell-sh/osh') || !dryRun.includes('version: v0.1.0')) {
      errors.push(`Unexpected install.sh --dry-run output:\n${dryRun}`);
    }
  } catch (err) {
    errors.push(`dist/install.sh --dry-run failed: ${err.message}`);
  }
}

// 3. Check internal links in dist/*.html
const htmlFiles = walk(distDir).filter((f) => f.endsWith('.html'));
const hrefRe = /(?:href|src)="([^"]+)"/g;

function targetExists(rawRef) {
  if (
    rawRef.startsWith('http://') ||
    rawRef.startsWith('https://') ||
    rawRef.startsWith('mailto:') ||
    rawRef.startsWith('data:') ||
    rawRef.startsWith('#')
  ) {
    return true;
  }
  const clean = rawRef.split('#')[0].split('?')[0];
  if (!clean || !clean.startsWith('/')) return true;
  const rel = clean.slice(1);
  if (rel === '') return fs.existsSync(path.join(distDir, 'index.html'));
  const direct = path.join(distDir, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return true;
  if (fs.existsSync(path.join(direct, 'index.html'))) return true;
  if (fs.existsSync(`${direct}.html`)) return true;
  return false;
}

for (const htmlFile of htmlFiles) {
  const html = fs.readFileSync(htmlFile, 'utf8');
  const relFile = path.relative(root, htmlFile);
  let match;
  while ((match = hrefRe.exec(html)) !== null) {
    const ref = match[1];
    if (!targetExists(ref)) {
      errors.push(`Broken internal reference in ${relFile}: ${ref}`);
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

// 4. Source hygiene checks (LOC cap, transition: all, forbidden prose patterns)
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
  `verify-site passed: ${htmlFiles.length} HTML pages, ${srcFiles.length} source files, install.sh dry-run OK.`
);
