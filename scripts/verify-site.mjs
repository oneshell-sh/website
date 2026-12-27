import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { verifySeoAndBlog } from './verify-seo.mjs';
import { verifyHeroInvariants, verifySiteInvariants } from './verify-invariants.mjs';
import { checkProseHygiene, walk } from './verify-utils.mjs';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const srcDir = path.join(root, 'src');

const errors = [];

// Read canonical version & benchmark constants from src/data/* (single source of truth)
function extractConstant(relPath, regex, label) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing canonical data file: ${relPath}`);
    return null;
  }
  const match = fs.readFileSync(full, 'utf8').match(regex);
  if (!match) {
    errors.push(`Could not parse ${label} from ${relPath}`);
    return null;
  }
  return match[1];
}

const siteVersion = extractConstant('src/data/site.ts', /export const SITE_VERSION = '([^']+)'/, 'SITE_VERSION');
const siteReleaseTag = siteVersion ? `v${siteVersion}` : null;
const bloodVersion = extractConstant('src/data/blood.ts', /export const BLOOD_VERSION = '([^']+)'/, 'BLOOD_VERSION');
const bloodReleaseTag = bloodVersion ? `v${bloodVersion}` : null;
const measuredVersion = extractConstant('src/data/benchmarks.ts', /oshVersion:\s*'([^']+)'/, 'BENCH_META.oshVersion');
const measuredCommit = extractConstant('src/data/benchmarks.ts', /commit:\s*'([^']+)'/, 'BENCH_META.commit');

if (fs.existsSync(path.join(root, 'public', 'llms.txt'))) {
  errors.push('Remove static public/llms.txt; /llms.txt is generated from src/pages/llms.txt.ts');
}

// 1. Required dist artifacts
const requiredDist = [
  'index.html',
  'benchmarks/index.html',
  'docs/index.html',
  'blood/index.html',
  '404.html',
  'install.sh',
  'setup.md',
  'SKILL.md',
  'theme-init.js',
  'favicon.svg',
  'favicon-blood.svg',
  'logo.svg',
  'logo.png',
  'apple-touch-icon.png',
  'robots.txt',
  'llms.txt',
  'benchmarks-summary.json',
  'sitemap-index.xml',
  'og-image.png',
  'og-blood.png',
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
  for (const requiredHeader of [
    'X-Content-Type-Options: nosniff',
    'X-Frame-Options: DENY',
    'Strict-Transport-Security:',
    'Content-Security-Policy:',
  ]) {
    if (!headers.includes(requiredHeader)) {
      errors.push(`dist/_headers missing required header: ${requiredHeader}`);
    }
  }
  const cspLine = headers.split('\n').find((line) => line.trim().startsWith('Content-Security-Policy:')) ?? '';
  for (const directive of [
    "default-src 'none'",
    "script-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
  ]) {
    if (!cspLine.includes(directive)) {
      errors.push(`dist/_headers CSP missing required directive: ${directive}`);
    }
  }
  if (!headers.includes('/setup.md') || !headers.includes('/SKILL.md') || !headers.includes('text/markdown')) {
    errors.push('dist/_headers missing /setup.md or /SKILL.md text/markdown Content-Type rule');
  }
  if (!headers.includes('/benchmarks-summary.json') || !headers.includes('application/json')) {
    errors.push('dist/_headers missing /benchmarks-summary.json application/json Content-Type rule');
  }
}

// 1b2. Classic public/*.js syntax checks are executed inside verifySiteInvariants()

// 1c. Verify agent setup runbook (setup.md)
const setupMdPath = path.join(distDir, 'setup.md');
if (fs.existsSync(setupMdPath)) {
  const setupMd = fs.readFileSync(setupMdPath, 'utf8');
  for (const requiredText of ['PATH=/usr/bin:/bin', '~/.cargo/libexec/osh', 'osh doctor']) {
    if (!setupMd.includes(requiredText)) {
      errors.push(`dist/setup.md missing required snippet: "${requiredText}"`);
    }
  }
  if (!/never register bare osh/i.test(setupMd)) {
    errors.push('dist/setup.md missing required "never register bare osh" warning');
  }
  if (siteVersion && (!setupMd.includes(`osh\` ${siteVersion}`) || !setupMd.includes(siteReleaseTag))) {
    errors.push(`public/setup.md version drifted from src/data/site.ts (expected ${siteVersion} / ${siteReleaseTag})`);
  }
}

// 1d. Verify cross-agent skill (SKILL.md)
const skillMdPath = path.join(distDir, 'SKILL.md');
if (fs.existsSync(skillMdPath)) {
  const skillMd = fs.readFileSync(skillMdPath, 'utf8');
  if (!skillMd.startsWith('---\n') || !skillMd.includes('name: osh') || !skillMd.includes('osh login-shell')) {
    errors.push('dist/SKILL.md missing expected frontmatter or osh login-shell guidance');
  }
  if (siteReleaseTag && (!skillMd.includes(`Prebuilt \`${siteReleaseTag}\``) || !skillMd.includes(`osh ${siteVersion}`))) {
    errors.push(`public/SKILL.md version drifted from src/data/site.ts (expected ${siteVersion} / ${siteReleaseTag})`);
  }
}

// 1e. Verify dist/benchmarks-summary.json
const summaryJsonPath = path.join(distDir, 'benchmarks-summary.json');
if (fs.existsSync(summaryJsonPath)) {
  try {
    const data = JSON.parse(fs.readFileSync(summaryJsonPath, 'utf8'));
    if (data.schema !== 'oneshell-benchmarks-summary-v1') {
      errors.push(`dist/benchmarks-summary.json unexpected schema: ${data.schema}`);
    }
    if (data.kind !== 'summary_medians_only') {
      errors.push(`dist/benchmarks-summary.json unexpected kind: ${data.kind}`);
    }
    if (siteReleaseTag && measuredVersion && (data.siteRelease !== siteReleaseTag || data.measuredRelease !== measuredVersion)) {
      errors.push(`dist/benchmarks-summary.json unexpected versions: site=${data.siteRelease} (expected ${siteReleaseTag}) measured=${data.measuredRelease} (expected ${measuredVersion})`);
    }
    if (bloodReleaseTag && data.bloodEdition?.version !== bloodReleaseTag) {
      errors.push(`dist/benchmarks-summary.json bloodEdition.version=${data.bloodEdition?.version} (expected ${bloodReleaseTag} from src/data/blood.ts)`);
    }
    if (!Array.isArray(data.compute) || data.compute.length !== 3) {
      errors.push('dist/benchmarks-summary.json expected 3 compute dialect tabs');
    }
    if (!Array.isArray(data.plugins) || data.plugins.length !== 14) {
      errors.push('dist/benchmarks-summary.json expected 14 plugin benchmark rows');
    }
    if (!Array.isArray(data.compatibility) || data.compatibility.length !== 4) {
      errors.push('dist/benchmarks-summary.json expected 4 compatibility suite metrics');
    }
  } catch (err) {
    errors.push(`dist/benchmarks-summary.json failed JSON parse: ${err.message}`);
  }
}

// 1f. Verify dist/docs/index.html direct release archive & checksum links
const docsHtmlPath = path.join(distDir, 'docs', 'index.html');
if (fs.existsSync(docsHtmlPath) && siteReleaseTag) {
  const docsHtml = fs.readFileSync(docsHtmlPath, 'utf8');
  const expectedReleaseUrls = [
    `https://github.com/oneshell-sh/osh/releases/download/${siteReleaseTag}/osh-${siteReleaseTag}-x86_64-unknown-linux-gnu.tar.gz`,
    `https://github.com/oneshell-sh/osh/releases/download/${siteReleaseTag}/osh-${siteReleaseTag}-aarch64-unknown-linux-gnu.tar.gz`,
    `https://github.com/oneshell-sh/osh/releases/download/${siteReleaseTag}/osh-${siteReleaseTag}-aarch64-apple-darwin.tar.gz`,
    `https://github.com/oneshell-sh/osh/releases/download/${siteReleaseTag}/osh-${siteReleaseTag}-x86_64-apple-darwin.tar.gz`,
    `https://github.com/oneshell-sh/osh/releases/download/${siteReleaseTag}/SHA256SUMS`,
  ];
  for (const url of expectedReleaseUrls) {
    if (!docsHtml.includes(url)) {
      errors.push(`dist/docs/index.html missing direct release URL: ${url}`);
    }
  }
}

// 2. Executable sanity & lint checks for dist/install.sh
const installScript = path.join(distDir, 'install.sh');
if (fs.existsSync(installScript)) {
  const scriptSrc = fs.readFileSync(installScript, 'utf8');
  const scriptLines = scriptSrc.split('\n');
  for (let i = 0; i < scriptLines.length; i++) {
    const line = scriptLines[i];
    if (/^\s*#/.test(line)) continue;
    const arrayMatches = line.matchAll(/\$\{([A-Za-z_][A-Za-z0-9_]*)\[@\]([^}]*)\}/g);
    for (const m of arrayMatches) {
      const rest = m[2];
      if (!rest.startsWith('+')) {
        errors.push(`dist/install.sh:${i + 1} contains unguarded empty-array expansion "${m[0]}" (unsafe in bash 3.2 set -u)`);
      }
    }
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
    { args: ['--blood', '--dry-run'], expects: ['repo: oneshell-sh/osh-blood', 'version: latest', 'resolved at install time', '/.local/bin/osh', 'shims-dir:'] },
    ...(bloodReleaseTag ? [{ args: ['--blood', '--version', bloodReleaseTag, '--dry-run'], expects: ['repo: oneshell-sh/osh-blood', `version: ${bloodReleaseTag}`, `osh-${bloodReleaseTag}-`] }] : []),
    ...(siteReleaseTag && siteVersion ? [
      { args: ['--version', siteReleaseTag, '--dry-run'], expects: ['repo: oneshell-sh/osh', `version: ${siteReleaseTag}`, `osh-${siteReleaseTag}-`] },
      { args: ['--version', siteVersion, '--dry-run'], expects: ['repo: oneshell-sh/osh', `version: ${siteReleaseTag}`, `osh-${siteReleaseTag}-`] },
    ] : []),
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

  // Test login-shell uninstall guard (H1) and dry-run preflight (M4)
  const tmpGuard = fs.mkdtempSync(path.join(os.tmpdir(), 'osh-verify-uninstall-'));
  const tmpBinDir = path.join(tmpGuard, 'bin');
  const tmpShimsDir = path.join(tmpGuard, 'shims');
  const nonCanonicalShims = `${tmpShimsDir}/.`;
  try {
    fs.mkdirSync(tmpBinDir, { recursive: true });
    fs.mkdirSync(tmpShimsDir, { recursive: true });

    // Non-matching real account login shell should NOT falsely refuse just because $SHELL points to an unrelated shim
    const realAccountEnv = { ...process.env, SHELL: path.join(tmpShimsDir, 'zsh') };
    const realAccountOut = execFileSync(
      'bash',
      [installScript, '--uninstall', '--dry-run', '--dest', tmpBinDir, '--shims-dir', tmpShimsDir],
      { encoding: 'utf8', env: realAccountEnv },
    );
    if (realAccountOut.includes('warning: login shell')) {
      errors.push(`install.sh --uninstall --dry-run falsely warned when account shell does not match temp shims:\n${realAccountOut}`);
    }

    // Fallback to $SHELL when account login shell cannot be resolved; non-canonical /./ path must still match
    const noAccountEnv = {
      ...process.env,
      USER: '__osh_verify_no_account__',
      SHELL: path.join(tmpShimsDir, 'zsh'),
    };
    const dryWarn = execFileSync(
      'bash',
      [installScript, '--uninstall', '--dry-run', '--dest', tmpBinDir, '--shims-dir', nonCanonicalShims],
      { encoding: 'utf8', env: noAccountEnv },
    );
    if (!dryWarn.includes('warning: login shell')) {
      errors.push(`install.sh --uninstall --dry-run did not warn for non-canonical shims path:\n${dryWarn}`);
    }
    let refused = false;
    try {
      execFileSync(
        'bash',
        [installScript, '--uninstall', '--dest', tmpBinDir, '--shims-dir', nonCanonicalShims],
        { encoding: 'utf8', env: noAccountEnv, stdio: 'pipe' },
      );
    } catch (refuseErr) {
      refused = refuseErr.status === 1 && String(refuseErr.stderr || '').includes('refusing to uninstall');
    }
    if (!refused) {
      errors.push('install.sh --uninstall did not refuse (exit 1) for non-canonical shims path when SHELL points to osh shim');
    }

    // Dry-run preflight rejects identical --dest and --shims-dir
    let sameDirRejected = false;
    try {
      execFileSync(
        'bash',
        [installScript, '--dry-run', '--dest', tmpBinDir, '--shims-dir', tmpBinDir],
        { encoding: 'utf8', stdio: 'pipe' },
      );
    } catch (sameErr) {
      sameDirRejected = sameErr.status === 2;
    }
    if (!sameDirRejected) {
      errors.push('install.sh --dry-run did not reject identical --dest and --shims-dir with exit 2');
    }

    // Dry-run preflight rejects existing regular file conflict inside --shims-dir
    const conflictShim = path.join(tmpShimsDir, 'bash');
    fs.writeFileSync(conflictShim, '#!/bin/sh\n');
    let conflictRejected = false;
    try {
      execFileSync(
        'bash',
        [installScript, '--dry-run', '--dest', tmpBinDir, '--shims-dir', tmpShimsDir],
        { encoding: 'utf8', stdio: 'pipe' },
      );
    } catch (conflictErr) {
      conflictRejected = conflictErr.status === 2 && String(conflictErr.stderr || '').includes('non-symlink');
    }
    if (!conflictRejected) {
      errors.push('install.sh --dry-run did not reject regular file conflict in --shims-dir with exit 2');
    }
    fs.unlinkSync(conflictShim);

    // Uninstall removes only symlinks targeting the selected binPath, leaving other installations untouched
    const selectedBin = path.join(tmpBinDir, 'osh');
    const otherBin = path.join(tmpGuard, 'other-bin', 'osh');
    fs.mkdirSync(path.dirname(otherBin), { recursive: true });
    fs.writeFileSync(selectedBin, '#!/bin/sh\n');
    fs.writeFileSync(otherBin, '#!/bin/sh\n');
    const ownShim = path.join(tmpShimsDir, 'zsh');
    const foreignShim = path.join(tmpShimsDir, 'bash');
    fs.symlinkSync(selectedBin, ownShim);
    fs.symlinkSync(otherBin, foreignShim);
    const uninstallOut = execFileSync(
      'bash',
      [installScript, '--uninstall', '--dry-run', '--dest', tmpBinDir, '--shims-dir', tmpShimsDir],
      { encoding: 'utf8', env: realAccountEnv },
    );
    if (!uninstallOut.includes(`would remove shim: ${ownShim}`)) {
      errors.push(`install.sh --uninstall --dry-run did not list own shim:\n${uninstallOut}`);
    }
    if (uninstallOut.includes(`would remove shim: ${foreignShim}`)) {
      errors.push(`install.sh --uninstall --dry-run listed foreign shim pointing to another osh install:\n${uninstallOut}`);
    }

    // Blood edition installs directly to --dest by default (and still accepts --replace as a no-op)
    const bloodDirect = execFileSync(
      'bash',
      [installScript, '--blood', '--dry-run', '--dest', tmpBinDir],
      { encoding: 'utf8', env: realAccountEnv },
    );
    if (!bloodDirect.includes('repo: oneshell-sh/osh-blood')) {
      errors.push(`install.sh --blood --dry-run --dest did not succeed:\n${bloodDirect}`);
    }
    const bloodReplaced = execFileSync(
      'bash',
      [installScript, '--blood', '--dry-run', '--dest', tmpBinDir, '--replace'],
      { encoding: 'utf8', env: realAccountEnv },
    );
    if (!bloodReplaced.includes('repo: oneshell-sh/osh-blood')) {
      errors.push(`install.sh --blood --dry-run --replace did not succeed:\n${bloodReplaced}`);
    }
  } finally {
    fs.rmSync(tmpGuard, { recursive: true, force: true });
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

  // Landing-page copy gate: keep human-facing pages free of audit/benchmark caveats
  if (relFile === 'dist/index.html' || relFile === 'dist/blood/index.html') {
    const visibleText = bodyOnly.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const forbiddenJargon = [
      /\bgovernor\b/i,
      /\bpowersave\b/i,
      /\bmedian of \d+/i,
      /\bclamped\b/i,
      /\benv-skipped\b/i,
      /\bsite ships\b/i,
      /\.ztst\b/i,
      /\bosh\.zle\b/i,
      /\bnot for login\b/i,
      /\bRyzen\s+7\b/i,
      /\bMeasured ratio\b/i,
    ];
    for (const re of forbiddenJargon) {
      const m = visibleText.match(re);
      if (m) {
        errors.push(`Landing-page copy gate: "${relFile}" contains audit/benchmark jargon ("${m[0]}") — move technical caveats to /benchmarks, /docs, or llms.txt.`);
      }
    }
    const budgets = [
      { cls: 'pillar-desc', max: 160 },
      { cls: 'deck-meta', max: 80 },
    ];
    for (const { cls, max } of budgets) {
      const elRe = new RegExp(`<[a-z0-9]+\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/[a-z0-9]+>`, 'gi');
      let em;
      while ((em = elRe.exec(bodyOnly)) !== null) {
        const text = em[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        if (text.length > max) {
          errors.push(`Landing-page copy gate: "${relFile}" .${cls} length ${text.length} > ${max}: "${text.slice(0, 80)}..."`);
        }
      }
    }
  }
}

// 4. Sitemap trailing-slash check
const sitemapPath = path.join(distDir, 'sitemap-0.xml');
if (fs.existsSync(sitemapPath)) {
  const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
  if (
    sitemapXml.includes('/docs/</loc>') ||
    sitemapXml.includes('/benchmarks/</loc>') ||
    sitemapXml.includes('/blood/</loc>')
  ) {
    errors.push('dist/sitemap-0.xml contains trailing-slash URLs that conflict with canonical URLs');
  }
  if (
    !sitemapXml.includes('https://oneshell.sh/docs</loc>') ||
    !sitemapXml.includes('https://oneshell.sh/benchmarks</loc>') ||
    !sitemapXml.includes('https://oneshell.sh/blood</loc>')
  ) {
    errors.push('dist/sitemap-0.xml missing expected non-trailing-slash URLs (/docs, /benchmarks, /blood)');
  }
}

// 4b. Verify 404 page has noindex
const notFoundPath = path.join(distDir, '404.html');
if (fs.existsSync(notFoundPath)) {
  const notFoundHtml = fs.readFileSync(notFoundPath, 'utf8');
  if (!notFoundHtml.includes('<meta name="robots" content="noindex"')) {
    errors.push('dist/404.html missing <meta name="robots" content="noindex">');
  }
}

// 5. Verify generated dist/llms.txt matches canonical data sources
const distLlmsPath = path.join(distDir, 'llms.txt');
if (fs.existsSync(distLlmsPath)) {
  const llms = fs.readFileSync(distLlmsPath, 'utf8');
  for (const snippet of [
    'Keep your dotfiles. Lose the lag.',
    siteReleaseTag,
    measuredVersion,
    measuredCommit,
    bloodReleaseTag,
    'SKILL.md',
    '~/.cargo/libexec/osh',
    'osh zsh vs zsh 5.9.3',
    'https://oneshell.sh/benchmarks',
    'https://oneshell.sh/benchmarks-summary.json',
    'https://oneshell.sh/blood',
  ].filter(Boolean)) {
    if (!llms.includes(snippet)) {
      errors.push(`dist/llms.txt missing expected entry from src/pages/llms.txt.ts: "${snippet}"`);
    }
  }
  if (llms.includes('\u2014') || llms.includes(' \u2013 ')) {
    errors.push('dist/llms.txt contains forbidden em-dash or spaced en-dash');
  }
}

// 6. Source hygiene checks (LOC cap, transition: all, forbidden prose patterns)
const srcFiles = walk(srcDir).filter((f) => /\.(astro|ts|css|js|mjs)$/.test(f));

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
  errors.push(...checkProseHygiene(content, relFile));
  if (/\b(?:eyebrow|kicker)\b/i.test(content)) {
    errors.push(`Forbidden eyebrow/kicker pattern in ${relFile}`);
  }
}

errors.push(...verifySeoAndBlog({ root, distDir, srcDir }));
errors.push(...verifyHeroInvariants({ distDir, srcDir }));
errors.push(...verifySiteInvariants({ root, distDir, srcDir }));

if (errors.length > 0) {
  console.error(`verify-site failed with ${errors.length} error(s):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `verify-site passed: ${htmlFiles.length} HTML pages, ${srcFiles.length} source files, zero inline module scripts, anchors/sitemap/llms/install.sh OK.`
);
