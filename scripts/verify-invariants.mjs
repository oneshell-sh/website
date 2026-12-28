import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { assertHeaderRules, walk } from './verify-utils.mjs';

export function verifyHeroInvariants({ distDir, srcDir }) {
  const errors = [];

  for (const rel of ['index.html', 'blood/index.html']) {
    const full = path.join(distDir, rel);
    if (!fs.existsSync(full)) continue;
    const html = fs.readFileSync(full, 'utf8');
    for (const forbidden of ['data-dialect-pause', 'dialect-pause-btn', 'Pause dialect']) {
      if (html.includes(forbidden)) {
        errors.push(
          `dist/${rel} contains removed dialect pause control "${forbidden}" (use initDialectRoller in src/scripts/heroWidgets.ts without a pause button)`,
        );
      }
    }
  }

  for (const rel of ['components/HeroInstrument.astro', 'components/BloodHero.astro']) {
    const full = path.join(srcDir, rel);
    if (!fs.existsSync(full)) continue;
    const src = fs.readFileSync(full, 'utf8');
    const rules = src.match(/\.install-cmd\s*\{[^}]*\}/g) ?? [];
    if (!rules.some((rule) => /white-space\s*:\s*nowrap\b/.test(rule))) {
      errors.push(
        `src/${rel} .install-cmd must keep white-space: nowrap (single-line horizontally scrollable install bar contract)`,
      );
    }
    if (rules.some((rule) => /white-space\s*:\s*normal\b/.test(rule))) {
      errors.push(
        `src/${rel} .install-cmd must not set white-space: normal (keep single-line horizontally scrollable install bar)`,
      );
    }
  }

  const bloodHtmlPath = path.join(distDir, 'blood/index.html');
  if (fs.existsSync(bloodHtmlPath)) {
    const bloodHtml = fs.readFileSync(bloodHtmlPath, 'utf8');
    for (const attr of ['data-blood-fill', 'data-rust-fill', 'data-native-fill']) {
      if (!bloodHtml.includes(attr)) {
        errors.push(`dist/blood/index.html missing 3-lane race bar marker: ${attr}`);
      }
    }
    if (!bloodHtml.includes('og-blood.png')) {
      errors.push('dist/blood/index.html missing og-blood.png metadata');
    }
    const footerMatch = bloodHtml.match(/<footer\b[^>]*class="[^"]*blood-footer[^"]*"[^>]*>([\s\S]*?)<\/footer>/i);
    if (footerMatch && /Rust Edition/i.test(footerMatch[1])) {
      errors.push(
        'dist/blood/index.html <footer class="blood-footer"> must not repeat "Rust Edition" (top surface ribbon owns the return link)',
      );
    }
  }

  return errors;
}

export function verifySiteInvariants({ root, distDir, srcDir }) {
  const errors = [];
  const publicDir = path.join(root, 'public');

  // 1. All classic public/*.js scripts must exist in dist/ and pass `node --check`
  if (fs.existsSync(publicDir)) {
    const classicScripts = fs
      .readdirSync(publicDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
      .map((entry) => entry.name)
      .sort();
    for (const name of classicScripts) {
      const distPath = path.join(distDir, name);
      if (!fs.existsSync(distPath)) {
        errors.push(`Missing built classic script: dist/${name}`);
        continue;
      }
      try {
        execFileSync('node', ['--check', distPath], { encoding: 'utf8' });
      } catch (err) {
        errors.push(`dist/${name} failed node --check: ${err.stderr || err.message}`);
      }
    }
  }

  // 2. Forbid unscoped `.copy-btn` selectors in src/styles/global.css
  const globalCssPath = path.join(srcDir, 'styles', 'global.css');
  if (fs.existsSync(globalCssPath)) {
    const rawCss = fs.readFileSync(globalCssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const selectorRe = /([^{}]+)\{/g;
    let match;
    while ((match = selectorRe.exec(rawCss)) !== null) {
      const rawSelector = match[1].trim();
      if (!rawSelector || rawSelector.startsWith('@')) continue;
      if (/(?:^|,)\s*\.copy-btn\b/.test(rawSelector)) {
        errors.push(
          `Unscoped ".copy-btn" selector "${rawSelector}" in src/styles/global.css (scope under .code-panel .copy-btn or component CSS to prevent dark-mode contrast clobber)`,
        );
      }
    }
  }

  // 3. Strict @view-transition isolation (allowed only in bloodViewTransition.css)
  const allowedVtFiles = new Set(['styles/bloodViewTransition.css']);
  for (const file of walk(srcDir).filter((f) => /\.(astro|css|ts|js|mjs)$/.test(f))) {
    const rel = path.relative(srcDir, file).split(path.sep).join('/');
    if (allowedVtFiles.has(rel)) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('@view-transition')) {
      errors.push(
        `Forbidden @view-transition in src/${rel} (keep @view-transition strictly in src/styles/bloodViewTransition.css)`,
      );
    }
  }

  const htmlFiles = walk(distDir).filter((f) => f.endsWith('.html'));
  const styleHrefRe = /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi;
  const inlineStyleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  for (const htmlFile of htmlFiles) {
    const relHtml = path.relative(distDir, htmlFile).split(path.sep).join('/');
    const html = fs.readFileSync(htmlFile, 'utf8');
    if (relHtml === 'index.html' || relHtml === 'blood/index.html') {
      const headMatch = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html);
      if (!headMatch) {
        errors.push(`dist/${relHtml} missing <head> for @view-transition check`);
        continue;
      }
      const head = headMatch[1];
      let vtStyleIdx = -1;
      let match;
      inlineStyleRe.lastIndex = 0;
      while ((match = inlineStyleRe.exec(head)) !== null) {
        if (match[1].includes('@view-transition')) {
          vtStyleIdx = match.index;
          break;
        }
      }
      if (vtStyleIdx === -1) {
        errors.push(
          `dist/${relHtml} missing inline <style> with @view-transition in <head>`,
        );
      } else {
        const firstScriptIdx = head.search(/<script\b/i);
        const firstLinkIdx = head.search(/<link\b[^>]*rel="stylesheet"/i);
        if (firstScriptIdx !== -1 && vtStyleIdx >= firstScriptIdx) {
          errors.push(
            `dist/${relHtml} inline @view-transition <style> must appear before first <script> in <head>`,
          );
        }
        if (firstLinkIdx !== -1 && vtStyleIdx >= firstLinkIdx) {
          errors.push(
            `dist/${relHtml} inline @view-transition <style> must appear before first stylesheet <link> in <head>`,
          );
        }
      }
      continue;
    }
    let styleMatch;
    inlineStyleRe.lastIndex = 0;
    while ((styleMatch = inlineStyleRe.exec(html)) !== null) {
      if (styleMatch[1].includes('@view-transition')) {
        errors.push(`dist/${relHtml} inlines @view-transition (keep opt-in strictly on / and /blood)`);
      }
    }
    let linkMatch;
    styleHrefRe.lastIndex = 0;
    while ((linkMatch = styleHrefRe.exec(html)) !== null) {
      const href = linkMatch[1].split('?')[0];
      if (!href.startsWith('/')) continue;
      const cssFile = path.join(distDir, href.slice(1));
      if (fs.existsSync(cssFile) && fs.readFileSync(cssFile, 'utf8').includes('@view-transition')) {
        errors.push(`dist/${relHtml} loads ${href} containing @view-transition (keep opt-in strictly on / and /blood)`);
      }
    }
  }

  // 4. Every root public/og-*.png must exist in dist/ and have a _headers rule
  const headersPath = path.join(distDir, '_headers');
  const headersText = fs.existsSync(headersPath) ? fs.readFileSync(headersPath, 'utf8') : '';
  if (fs.existsSync(publicDir)) {
    const ogFiles = fs
      .readdirSync(publicDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /^og-.*\.png$/.test(entry.name))
      .map((entry) => entry.name)
      .sort();
    errors.push(
      ...assertHeaderRules(
        headersText,
        ogFiles.map((name) => `/${name}`),
        'dist/_headers missing cache rule for',
      ),
    );
    for (const name of ogFiles) {
      if (!fs.existsSync(path.join(distDir, name))) {
        errors.push(`Missing built OG image: dist/${name}`);
      }
    }
  }

  // 5. Cross-repo mirror drift check when local ../osh checkout exists
  const oshDir = process.env.OSH_REPO_DIR || path.resolve(root, '..', 'osh');
  if (fs.existsSync(oshDir)) {
    const mirrors = [
      {
        siteRel: 'public/install.sh',
        oshRel: 'scripts/install.sh',
        syncCmd: 'cp public/install.sh ../osh/scripts/install.sh',
      },
      {
        siteRel: 'public/SKILL.md',
        oshRel: 'skills/osh/SKILL.md',
        syncCmd: 'cp ../osh/skills/osh/SKILL.md public/SKILL.md',
      },
    ];
    for (const m of mirrors) {
      const siteFile = path.join(root, m.siteRel);
      const oshFile = path.join(oshDir, m.oshRel);
      if (fs.existsSync(siteFile) && fs.existsSync(oshFile)) {
        const a = fs.readFileSync(siteFile);
        const b = fs.readFileSync(oshFile);
        if (!a.equals(b)) {
          errors.push(`Mirror drift between ${m.siteRel} and ${oshFile} (sync with: ${m.syncCmd})`);
        }
      }
    }
  }

  return errors;
}
