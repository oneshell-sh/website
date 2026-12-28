import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'public', 'og');
fs.mkdirSync(outDir, { recursive: true });

function readTag(relPath, regex, label) {
  const match = fs.readFileSync(path.join(root, relPath), 'utf8').match(regex);
  if (!match) throw new Error(`Could not parse ${label} from ${relPath}`);
  return `v${match[1]}`;
}

const siteTag = readTag('src/data/site.ts', /export const SITE_VERSION = '([^']+)'/, 'SITE_VERSION');
const bloodTag = readTag('src/data/blood.ts', /export const BLOOD_VERSION = '([^']+)'/, 'BLOOD_VERSION');

function escapeXml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const cards = [
  {
    file: 'blog-introducing-oneshell.png',
    bg: '#FBFBFB',
    cardBg: '#FFFFFF',
    border: '#E4E4E7',
    ink: '#09090B',
    muted: '#54545E',
    accent: '#2563EB',
    accentBg: 'rgba(37,99,235,0.10)',
    tag: `RELEASE · ${siteTag}`,
    title1: 'OneShell (osh):',
    title2: 'Drop-in Zsh & Bash',
    title3: 'with a Tier-2 JIT',
    subtitle: 'Keep your dotfiles. Lose the lag. Single 13.1 MB binary.',
    gridColor: 'rgba(9,9,11,0.06)',
    stats: [
      { label: 'ZSH 50K CALLS', value: '122x', sub: '2.92 ms vs 356.1 ms' },
      { label: 'SYNTAX-HL LIVE', value: '2.05x', sub: '117.2 ms vs 240.5 ms' },
      { label: 'ZSH DIFF SUITE', value: '1,454', sub: '100% executed pass' },
    ],
    footer: 'oneshell.sh/blog/introducing-oneshell',
    dark: false,
  },
  {
    file: 'blog-inside-osh-tier2-jit-and-formal-verification.png',
    bg: '#09090B',
    cardBg: '#121216',
    border: '#27272A',
    ink: '#FAFAFA',
    muted: '#A1A1AA',
    accent: '#60A5FA',
    accentBg: 'rgba(96,165,250,0.14)',
    tag: 'ENGINEERING · INTERNALS',
    title1: 'How osh JIT-compiles',
    title2: 'hot shell loops',
    title3: 'without LLVM',
    subtitle: 'Dual-tier VM, Forge JIT 0.2.2, W^X sealing, and Miri.',
    gridColor: 'rgba(250,250,250,0.055)',
    stats: [
      { label: 'OSR THRESHOLD', value: '32 / 16', sub: 'backedges / calls' },
      { label: 'RUNTIME LLVM', value: '0 MB', sub: '13.1 MB binary' },
      { label: 'FORMAL SPECS', value: '7 TLA+', sub: 'W^X + Miri verified' },
    ],
    footer: 'oneshell.sh/blog/inside-osh-tier2-jit-and-formal-verification',
    dark: true,
  },
  {
    file: 'blog-rewriting-oneshell-in-blood.png',
    bg: '#0A0A0A',
    cardBg: '#140C0F',
    border: '#3B1921',
    ink: '#F4F1F2',
    muted: '#B5A8AC',
    accent: '#F23652',
    accentBg: 'rgba(242,54,82,0.16)',
    tag: `EXPERIMENT · ${bloodTag}`,
    title1: 'We had a fast shell',
    title2: 'in Rust. Then we',
    title3: 'rewrote it in Blood.',
    subtitle: 'Typed effects, pure-Blood x86-64 JIT, alpha boundaries.',
    gridColor: 'rgba(242,54,82,0.09)',
    stats: [
      { label: 'BINARY (LTO)', value: '8.2 MB', sub: '7.85 MiB · standalone' },
      { label: 'DASH GLOB & TRIM', value: '1.90x', sub: 'faster vs Rust 0.1.2' },
      { label: 'TIER-2 JIT', value: 'Pure Blood', sub: 'x86-64 OSR · built-in' },
    ],
    footer: 'oneshell.sh/blog/rewriting-oneshell-in-blood',
    dark: true,
  },
];

function buildSvg(c) {
  const dots = [];
  for (let x = 24; x < 1200; x += 36) {
    for (let y = 24; y < 630; y += 36) {
      dots.push(`<circle cx="${x}" cy="${y}" r="1.2" fill="${c.gridColor}"/>`);
    }
  }

  const statBoxes = c.stats
    .map((s, idx) => {
      const y = 112 + idx * 138;
      return `
  <rect x="812" y="${y}" width="320" height="118" rx="14" fill="${c.cardBg}" stroke="${c.border}" stroke-width="1.5"/>
  <text x="840" y="${y + 34}" font-family="JetBrains Mono, monospace" font-size="14" font-weight="600" letter-spacing="1.2" fill="${c.muted}">${escapeXml(s.label)}</text>
  <text x="840" y="${y + 78}" font-family="JetBrains Mono, monospace" font-size="40" font-weight="700" fill="${c.accent}">${escapeXml(s.value)}</text>
  <text x="840" y="${y + 102}" font-family="Roboto, sans-serif" font-size="15" fill="${c.muted}">${escapeXml(s.sub)}</text>`;
    })
    .join('\n');

  const logoBg = c.dark ? '#18181B' : '#09090B';
  const accentBarColor = c.accent;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${c.bg}"/>
  <g>${dots.join('')}</g>
  <rect x="0" y="0" width="1200" height="6" fill="${accentBarColor}"/>

  <!-- Brand mark -->
  <rect x="68" y="54" width="38" height="38" rx="9" fill="${logoBg}" stroke="${c.border}" stroke-width="1.2"/>
  <path d="M81 66L89 73L81 80" stroke="${c.accent}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <line x1="90" y1="80" x2="97" y2="80" stroke="#FAFAFA" stroke-width="3.2" stroke-linecap="round"/>
  <text x="120" y="81" font-family="Roboto, sans-serif" font-size="25" font-weight="700" fill="${c.ink}" letter-spacing="-0.6">OneShell</text>

  <!-- Section pill -->
  <rect x="68" y="132" width="276" height="34" rx="17" fill="${c.accentBg}"/>
  <text x="88" y="154" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="700" letter-spacing="0.9" fill="${c.accent}">${escapeXml(c.tag)}</text>

  <!-- Headline -->
  <text x="68" y="232" font-family="Roboto, sans-serif" font-size="56" font-weight="700" letter-spacing="-1.6" fill="${c.ink}">${escapeXml(c.title1)}</text>
  <text x="68" y="298" font-family="Roboto, sans-serif" font-size="56" font-weight="700" letter-spacing="-1.6" fill="${c.ink}">${escapeXml(c.title2)}</text>
  <text x="68" y="364" font-family="Roboto, sans-serif" font-size="56" font-weight="700" letter-spacing="-1.6" fill="${c.ink}">${escapeXml(c.title3)}</text>

  <!-- Subtitle -->
  <text x="68" y="422" font-family="Roboto, sans-serif" font-size="23" font-weight="400" fill="${c.muted}">${escapeXml(c.subtitle)}</text>

  <!-- Stat cards -->
  ${statBoxes}

  <!-- Footer -->
  <line x1="68" y1="538" x2="1132" y2="538" stroke="${c.border}" stroke-width="1.2"/>
  <text x="68" y="578" font-family="JetBrains Mono, monospace" font-size="17" fill="${c.muted}">${escapeXml(c.footer)}</text>
  <text x="1132" y="578" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="16" font-weight="600" fill="${c.ink}">MIT / Apache-2.0</text>
</svg>`;
}

for (const card of cards) {
  const svg = buildSvg(card);
  const outPath = path.join(outDir, card.file);
  execFileSync('rsvg-convert', ['-w', '1200', '-h', '630', '-o', outPath], {
    input: svg,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  const size = fs.statSync(outPath).size;
  console.log(`generated ${path.relative(root, outPath)} (${size} bytes)`);
}
