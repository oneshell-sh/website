import fs from 'node:fs';
import path from 'node:path';

export function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

export const BANNED_COPY_TERMS = [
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
  /\bcrucial\b/i,
  /\badditionally\b/i,
  /\bfoster\b/i,
  /\bpivotal\b/i,
  /\bunderscore\b/i,
  /\btestament\b/i,
  /\butilize\b/i,
  /\bleverage\b/i,
];

export function checkProseHygiene(text, relPath, { checkOshbV8 = false } = {}) {
  const errors = [];
  if (text.includes('\u2014')) {
    errors.push(`Forbidden em-dash in ${relPath}`);
  }
  if (text.includes(' \u2013 ')) {
    errors.push(`Forbidden spaced en-dash in ${relPath}`);
  }
  if (checkOshbV8 && (/OSHB\s+v8\b/i.test(text) || /BYTECODE_CACHE_VERSION\s*=\s*8\b/.test(text))) {
    errors.push(`Stale OSHB v8 cache version in ${relPath} (live osh is v10)`);
  }
  const proseOnly = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]+`/g, ' ');
  for (const re of BANNED_COPY_TERMS) {
    const match = proseOnly.match(re);
    if (match) {
      errors.push(`Forbidden copy term "${match[0]}" in ${relPath}`);
    }
  }
  return errors;
}

export function assertHeaderRules(headersText, rules, labelPrefix = 'dist/_headers missing rule for') {
  const errors = [];
  for (const rule of rules) {
    if (!headersText.includes(rule)) {
      errors.push(`${labelPrefix} ${rule}`);
    }
  }
  return errors;
}
