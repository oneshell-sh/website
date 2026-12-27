import assert from 'node:assert/strict';
import path from 'node:path';
import {
  checkInstallCommandContracts,
  checkLandingHtml,
  checkMarkdownBlogPost,
  checkOgCardScript,
} from './verify-content.mjs';
import { checkProseHygiene } from './verify-utils.mjs';

const installScript = path.join(process.cwd(), 'dist', 'install.sh');

// --- Negative fixtures (MUST FAIL) ---

// 1. Old P0 Blood install command promising isolation without --dest / --no-shims
{
  const md = [
    'Test Blood Edition in isolation without touching an existing Rust `osh` install:',
    '',
    '```sh',
    'curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood',
    '~/.local/opt/osh-blood/bin/osh zsh',
    '```',
  ].join('\n');
  const errs = checkInstallCommandContracts(md, 'fixture-p0.md', installScript);
  assert.ok(errs.some((e) => e.includes('CMD-01')), `expected CMD-01 failure, got: ${errs}`);
}

// 2. Old introducing-oneshell.md paragraph mixing commit + CPU + governor + threads + sampling + warmup
{
  const md = [
    '---',
    "description: 'Release overview.'",
    '---',
    '',
    'We tested the official `osh v0.1.1` release binary (commit `cc5dc3f`, portable `--release` build) on an AMD Ryzen 7 8845HS (16 threads, `powersave` governor, median of 9 runs after 2 warmups).',
  ].join('\n');
  const errs = checkMarkdownBlogPost(md, 'fixture-bench-dump.md');
  assert.ok(errs.some((e) => e.includes('PLACE-01')), `expected PLACE-01, got: ${errs}`);
  assert.ok(errs.some((e) => e.includes('PLACE-02')), `expected PLACE-02, got: ${errs}`);
}

// 3. Old rewriting-oneshell-in-blood.md frontmatter with governor and LOC inventory
{
  const md = [
    '---',
    "tldr: 'Beats Rust osh under the performance governor.'",
    'keyFacts:',
    "  - 'Binary across 6 Blood packages, 386 production files, and 150,585 lines.'",
    '---',
    '',
    'Clean body.',
  ].join('\n');
  const errs = checkMarkdownBlogPost(md, 'fixture-meta.md');
  assert.ok(errs.filter((e) => e.includes('META-01')).length >= 2, `expected >=2 META-01 errors, got: ${errs}`);
}

// 4. Old /blood card leaking mutant count
{
  const html = '<main><p>5 specs cover parser against 11 mutants.</p></main>';
  const errs = checkLandingHtml(html, 'dist/blood/index.html');
  assert.ok(errs.some((e) => e.includes('META-01') && e.includes('mutants')), `expected landing META-01, got: ${errs}`);
}

// 5. Old inside-osh inventory line mixing file count + line count
{
  const md = [
    '---',
    "description: 'JIT internals.'",
    '---',
    '',
    'The workspace has 517 non-test `.rs` files, and 199,672 non-test lines.',
  ].join('\n');
  const errs = checkMarkdownBlogPost(md, 'fixture-inv.md');
  assert.ok(errs.some((e) => e.includes('INV-01')), `expected INV-01, got: ${errs}`);
}

// --- Positive fixtures (MUST PASS) ---

// 6. Fixed side-by-side Blood install command
{
  const md = [
    'Test Blood Edition in isolation without touching an existing Rust `osh` install:',
    '',
    '```sh',
    'curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood --dest "$HOME/.local/opt/osh-blood/bin" --no-shims',
    '"$HOME/.local/opt/osh-blood/bin/osh" zsh',
    '```',
  ].join('\n');
  const errs = checkInstallCommandContracts(md, 'fixture-good-install.md', installScript);
  assert.equal(errs.length, 0, `expected 0 errors, got: ${errs}`);
}

// 7. Authentic engineering prose with design thresholds and actionable warning
{
  const md = [
    '---',
    "description: 'Dual-tier VM and Forge JIT internals.'",
    "tldr: 'Hot loops enter native code at OSR_THRESHOLD = 32 without LLVM.'",
    'keyFacts:',
    "  - 'Nine of eleven crates forbid unsafe code.'",
    '---',
    '',
    '`SmallBytes` has a compile-time asserted size of 24 bytes. Arena pages move strictly from `PROT_NONE` to `RW` to `RX`.',
    '',
    'Do not set `osh-blood` as your default login shell yet.',
  ].join('\n');
  const errs = checkMarkdownBlogPost(md, 'fixture-good-blog.md');
  assert.equal(errs.length, 0, `expected 0 errors, got: ${errs}`);
}

// 8. Reasoned inline exemption suppresses PLACE-02
{
  const md = [
    '---',
    "description: 'Methodology test.'",
    '---',
    '',
    '<!-- content-allow PLACE-02: governor is the subject of this note -->',
    'Under the `powersave` governor on AMD Ryzen 7 (16 threads), median of 9 runs stayed flat.',
  ].join('\n');
  const errs = checkMarkdownBlogPost(md, 'fixture-exempt.md');
  assert.equal(errs.length, 0, `expected 0 errors with exemption, got: ${errs}`);
}

// 9. Banned prose word inside inline backticks does not false-positive
{
  const errs = checkProseHygiene('Use `leverage` as a variable name in shell code.', 'fixture-code-span.md');
  assert.equal(errs.length, 0, `expected 0 errors for backtick code span, got: ${errs}`);
}

// 10. OG card generator leaking mutant count fails META-01
{
  const src = "const card = { sub: '20 mutants checked' };";
  const errs = checkOgCardScript(src, 'fixture-generate-og.mjs');
  assert.ok(errs.some((e) => e.includes('META-01') && e.includes('mutant')), `expected OG META-01, got: ${errs}`);
}

// 11. Overlong Engineering notes card description fails META-01 budget
{
  const longDesc = 'A'.repeat(140);
  const html = `<main><p class="strip-desc">${longDesc}</p></main>`;
  const errs = checkLandingHtml(html, 'dist/index.html');
  assert.ok(errs.some((e) => e.includes('META-01') && e.includes('.strip-desc')), `expected .strip-desc budget error, got: ${errs}`);
}

console.log('test-verify-content passed: 7 negative and 4 positive fixtures OK.');
