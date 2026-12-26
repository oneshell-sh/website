import fs from 'node:fs';
import path from 'node:path';

export function verifyHeroInvariants({ root, distDir, srcDir }) {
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
