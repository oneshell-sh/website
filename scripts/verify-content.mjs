import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { walk } from './verify-utils.mjs';

const CONDITION_CATEGORIES = [
  ['governor', /\b(governor|powersave)\b/i],
  ['sampling', /\bmedian of \d+|\b\d+ interleaved\b/i],
  ['warmup', /\b\d+ warmups?\b/i],
  ['cpu', /\b(Ryzen|Xeon|EPYC|Core i[3579]|Apple M\d)\b/i],
  ['threads', /\b\d+ threads\b/i],
  ['build', /--release\b|--lto\b|\bbuild profile\b/i],
];

const INVENTORY_CATEGORIES = [
  ['file_count', /\b\d[\d,]*\s+(?:non-test|production|test)?\s*(?:`?\.\w+`?\s+)?files\b/i],
  ['line_count', /\b\d[\d,]*\s+(?:non-test|production|test)\s+lines\b/i],
  ['mutant_count', /\b\d[\d,]*\s+(?:negative-control\s+|everystate\s+|verify\.breaks\s+)?mutants?\b/i],
  ['env_skip', /\b\d[\d,]*\s+env(?:ironment)?\s+skips?\b/i],
  ['ztst_file', /\b[A-Z]\d\d[a-z]+\.ztst\b/],
  ['ci_gate', /\b\d+\s*\/\s*\d+\s+CI\s+gates?\b/i],
];

const COMMIT_HASH_RE = /\bcommit\s+[0-9a-f]{7,}\b/i;

const LANDING_FORBIDDEN = [
  /\bclamped\b/i,
  /\benv-skipped\b/i,
  /\bsite ships\b/i,
  /\.ztst\b/,
  /\bosh\.zle\b/,
  /\bnot for login\b/i,
  /\bMeasured ratio\b/i,
  /\bmutants?\b/i,
  /\bnon-test\b/i,
  /\bLOC\b/,
];

const META_FORBIDDEN = [
  ['condition', /\b(governor|powersave|median of \d+|\d+ warmups?)\b/i],
  ['commit', COMMIT_HASH_RE],
  ['inventory', /\b\d[\d,]*\s+(?:non-test\s+|production\s+)?(?:lines|files)\b/i],
  ['mutant', /\b\d[\d,]*\s+(?:negative-control\s+)?mutants?\b/i],
  ['env_skip', /\b\d[\d,]*\s+env(?:ironment)?\s+skips?\b/i],
];

const LANDING_BUDGETS = [
  { cls: 'pillar-desc', max: 160 },
  { cls: 'deck-meta', max: 80 },
  { cls: 'strip-desc', max: 120 },
];

function stripUrlsAndCode(text) {
  return text
    .replace(/https?:\/\/[^\s)>\]]+/g, ' ')
    .replace(/`[^`\n]+`/g, ' ');
}

function splitFrontmatter(markdown) {
  const m = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) return { frontmatter: '', body: markdown };
  return { frontmatter: m[1], body: m[2] };
}

function parseMetaFields(frontmatter) {
  const fields = [];
  const lines = frontmatter.split(/\r?\n/);
  let inKeyFacts = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dm = line.match(/^(description|tldr):\s*(.+)$/);
    if (dm) {
      inKeyFacts = false;
      fields.push({ name: dm[1], value: dm[2].trim().replace(/^['"]|['"]$/g, '') });
      continue;
    }
    if (/^keyFacts:\s*$/.test(line)) {
      inKeyFacts = true;
      continue;
    }
    if (inKeyFacts) {
      const item = line.match(/^\s+-\s+(.+)$/);
      if (item) {
        fields.push({ name: 'keyFacts', value: item[1].trim().replace(/^['"]|['"]$/g, '') });
      } else if (/^\S/.test(line)) {
        inKeyFacts = false;
      }
    }
  }
  return fields;
}

function hasAllowComment(prevLine, ruleId) {
  const m = prevLine && prevLine.match(/<!--\s*content-allow\s+([A-Z0-9-]+)\s*:\s*[^-]+-->/);
  return Boolean(m && m[1] === ruleId);
}

function parseArgs(rawArgs) {
  const args = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(rawArgs)) !== null) {
    args.push(m[1] ?? m[2] ?? m[3]);
  }
  return args;
}

function expandHome(rawPath, fakeHome) {
  const cleaned = rawPath.replace(/^["']|["']$/g, '');
  if (cleaned.startsWith('~/')) return path.join(fakeHome, cleaned.slice(2));
  if (cleaned.startsWith('$HOME/')) return path.join(fakeHome, cleaned.slice(6));
  if (cleaned.startsWith('${HOME}/')) return path.join(fakeHome, cleaned.slice(8));
  return cleaned;
}

export function checkMarkdownBlogPost(markdown, relPath) {
  const errors = [];
  const { frontmatter, body } = splitFrontmatter(markdown);

  // META-01: keep audit/benchmark dumps out of frontmatter summaries
  for (const { name, value } of parseMetaFields(frontmatter)) {
    for (const [label, re] of META_FORBIDDEN) {
      const m = value.match(re);
      if (m) {
        errors.push(`META-01 ${relPath} (${name}): contains ${label} detail ("${m[0]}") — keep summaries outcome-focused and link to /benchmarks or docs.`);
      }
    }
  }

  // Split body into prose blocks (ignoring fenced code blocks and ## Methodology)
  const lines = body.split(/\r?\n/);
  let inFence = false;
  let inMethodology = false;
  let prevRawLine = '';
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (/^\s*```/.test(raw)) {
      inFence = !inFence;
      prevRawLine = raw;
      continue;
    }
    if (inFence) {
      prevRawLine = raw;
      continue;
    }
    if (/^#{1,3}\s+/.test(raw)) {
      inMethodology = /^#{2,3}\s+methodology\b/i.test(raw);
      prevRawLine = raw;
      continue;
    }
    const trimmed = raw.trim();
    if (!trimmed || /^<!--/.test(trimmed)) {
      prevRawLine = raw;
      continue;
    }
    if (inMethodology) {
      prevRawLine = raw;
      continue;
    }

    const proseNoUrls = trimmed.replace(/https?:\/\/[^\s)>\]]+/g, ' ');
    const prose = stripUrlsAndCode(trimmed);

    // PLACE-01: no commit hashes in narrative prose (allow backticked hashes to be caught)
    const cm = proseNoUrls.match(/\bcommit\s+`?[0-9a-f]{7,}`?\b/i);
    if (cm && !hasAllowComment(prevRawLine, 'PLACE-01')) {
      errors.push(`PLACE-01 ${relPath}: contains commit hash ("${cm[0]}") outside ## Methodology.`);
    }

    // PLACE-02: reject >= 3 distinct benchmark-condition categories in one paragraph
    const condHits = CONDITION_CATEGORIES.filter(([, re]) => re.test(prose)).map(([k]) => k);
    if (condHits.length >= 3 && !hasAllowComment(prevRawLine, 'PLACE-02')) {
      errors.push(`PLACE-02 ${relPath}: paragraph mixes ${condHits.length} test conditions (${condHits.join(', ')}) — summarize in one sentence and link /benchmarks.`);
    }

    // INV-01: reject >= 2 distinct inventory-count categories in one line/row
    const invHits = INVENTORY_CATEGORIES.filter(([, re]) => re.test(trimmed)).map(([k]) => k);
    if (invHits.length >= 2 && !hasAllowComment(prevRawLine, 'INV-01')) {
      errors.push(`INV-01 ${relPath}: line mixes ${invHits.length} inventory counts (${invHits.join(', ')}) — move repository inventories to reference docs.`);
    }

    prevRawLine = raw;
  }

  return errors;
}

export function checkLandingHtml(html, relPath) {
  const errors = [];
  const bodyOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');
  const proseOnly = bodyOnly
    .replace(/<pre[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<code[\s\S]*?<\/code>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  const visibleText = bodyOnly.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  if (COMMIT_HASH_RE.test(proseOnly)) {
    const m = proseOnly.match(COMMIT_HASH_RE);
    errors.push(`PLACE-01 ${relPath}: landing page contains commit hash ("${m[0]}").`);
  }

  for (const [label, re] of CONDITION_CATEGORIES) {
    const m = proseOnly.match(re);
    if (m) {
      errors.push(`PLACE-02 ${relPath}: landing page contains benchmark condition (${label}: "${m[0]}") — move to /benchmarks.`);
    }
  }

  for (const re of LANDING_FORBIDDEN) {
    const m = visibleText.match(re);
    if (m) {
      errors.push(`META-01 ${relPath}: landing page contains audit/internal jargon ("${m[0]}") — move to /benchmarks, /docs, or llms.txt.`);
    }
  }

  for (const { cls, max } of LANDING_BUDGETS) {
    const elRe = new RegExp(`<([a-z0-9]+)\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi');
    let em;
    while ((em = elRe.exec(bodyOnly)) !== null) {
      const text = em[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (text.length > max) {
        errors.push(`META-01 ${relPath}: .${cls} length ${text.length} > ${max}: "${text.slice(0, 80)}..."`);
      }
    }
  }

  return errors;
}

export function checkInstallCommandContracts(markdown, relPath, installScriptPath) {
  const errors = [];
  if (!fs.existsSync(installScriptPath)) return errors;

  const blockRe = /([^\n]*)\r?\n+```(?:sh|bash)\r?\n([\s\S]*?)```/g;
  let m;
  while ((m = blockRe.exec(markdown)) !== null) {
    const leadLine = m[1] || '';
    const block = m[2];
    const installLine = block
      .split(/\r?\n/)
      .find((line) => line.includes('oneshell.sh/install.sh') && /\|\s*(?:ba)?sh\b/.test(line));
    if (!installLine) continue;

    const dashMatch = installLine.match(/\|\s*(?:ba)?sh\s+-s\s+--\s+(.+)$/);
    const rawArgs = dashMatch ? dashMatch[1].trim() : '';
    const args = rawArgs ? parseArgs(rawArgs) : [];

    // Check stated isolation intent matches explicit flags
    if (/in isolation|without touching/i.test(leadLine)) {
      if (!args.includes('--dest') || !args.includes('--no-shims')) {
        errors.push(`CMD-01 ${relPath}: block promises isolation ("${leadLine.trim()}") but omits --dest and/or --no-shims.`);
      }
    }

    const fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'osh-cmd-contract-'));
    try {
      const dryOut = execFileSync('bash', [installScriptPath, ...args, '--dry-run'], {
        encoding: 'utf8',
        env: { ...process.env, HOME: fakeHome },
      });
      const destMatch = dryOut.match(/^dest:\s*(.+)$/m);
      if (!destMatch) continue;
      const actualDest = destMatch[1].trim();

      // Verify any subsequent direct binary invocation in the same block matches actualDest
      const lines = block.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
      for (const line of lines) {
        if (line === installLine.trim()) continue;
        const tokMatch = line.match(/^((?:"[^"]*"|'[^']*'|[^\s]+)\/osh)(?:\s|$)/);
        if (!tokMatch) continue;
        const invoked = expandHome(tokMatch[1], fakeHome);
        if (invoked !== actualDest) {
          errors.push(`CMD-01 ${relPath}: follow-up command invokes "${tokMatch[1]}" (resolved ${invoked}) but install.sh --dry-run writes to "${actualDest}".`);
        }
      }
    } catch (err) {
      errors.push(`CMD-01 ${relPath}: install.sh dry-run failed for args "${rawArgs}": ${err.message}`);
    } finally {
      fs.rmSync(fakeHome, { recursive: true, force: true });
    }
  }

  return errors;
}

export function checkOgCardScript(source, relPath = 'scripts/generate-og.mjs') {
  const errors = [];
  const literals = source.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\r\n])*)\1/g);
  for (const lm of literals) {
    const val = lm[2];
    for (const [label, re] of META_FORBIDDEN) {
      const m = val.match(re);
      if (m) {
        errors.push(`META-01 ${relPath}: OG card contains ${label} detail ("${m[0]}") — keep social cards outcome-focused.`);
      }
    }
  }
  return errors;
}

export function verifyContentContracts({ root, distDir, srcDir }) {
  const errors = [];
  const installScriptPath = path.join(distDir, 'install.sh');

  // 1. Landing surfaces
  for (const rel of ['index.html', 'blood/index.html']) {
    const full = path.join(distDir, rel);
    if (fs.existsSync(full)) {
      errors.push(...checkLandingHtml(fs.readFileSync(full, 'utf8'), `dist/${rel}`));
    }
  }

  // 2. Engineering blog posts (prose placement + metadata + command contracts)
  const blogDir = path.join(srcDir, 'content', 'blog');
  for (const file of walk(blogDir).filter((f) => f.endsWith('.md'))) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    const md = fs.readFileSync(file, 'utf8');
    errors.push(...checkMarkdownBlogPost(md, rel));
    errors.push(...checkInstallCommandContracts(md, rel, installScriptPath));
  }

  // 3. Command contracts in agent runbooks
  for (const rel of ['public/setup.md', 'public/SKILL.md']) {
    const full = path.join(root, rel);
    if (fs.existsSync(full)) {
      errors.push(...checkInstallCommandContracts(fs.readFileSync(full, 'utf8'), rel, installScriptPath));
    }
  }

  // 4. Social OG card generator strings
  const ogScript = path.join(root, 'scripts', 'generate-og.mjs');
  if (fs.existsSync(ogScript)) {
    errors.push(...checkOgCardScript(fs.readFileSync(ogScript, 'utf8'), 'scripts/generate-og.mjs'));
  }

  return errors;
}
