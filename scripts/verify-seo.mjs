import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const EXPECTED_BLOG_SLUGS = [
  'introducing-oneshell',
  'inside-osh-tier2-jit-and-formal-verification',
  'rewriting-oneshell-in-blood',
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function expectedCanonicalForHtml(distDir, htmlFile) {
  const rel = path.relative(distDir, htmlFile).split(path.sep).join('/');
  if (rel === 'index.html') return 'https://oneshell.sh/';
  if (rel.endsWith('/index.html')) {
    return `https://oneshell.sh/${rel.slice(0, -'/index.html'.length)}`;
  }
  return `https://oneshell.sh/${rel.replace(/\.html$/, '')}`;
}

function extractJsonLdBlocks(html) {
  const re = /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  const blocks = [];
  let match;
  while ((match = re.exec(html)) !== null) {
    blocks.push(match[1].trim());
  }
  return blocks;
}

function collectTypes(parsed, out = new Set()) {
  if (!parsed || typeof parsed !== 'object') return out;
  if (Array.isArray(parsed)) {
    for (const item of parsed) collectTypes(item, out);
    return out;
  }
  if (typeof parsed['@type'] === 'string') out.add(parsed['@type']);
  else if (Array.isArray(parsed['@type'])) {
    for (const t of parsed['@type']) if (typeof t === 'string') out.add(t);
  }
  if (Array.isArray(parsed['@graph'])) collectTypes(parsed['@graph'], out);
  return out;
}

export function verifySeoAndBlog({ root, distDir, srcDir }) {
  const errors = [];

  // 1. Required blog, GEO, and OG artifacts
  const required = [
    'blog/index.html',
    'rss.xml',
    'llms-full.txt',
    ...EXPECTED_BLOG_SLUGS.map((slug) => `blog/${slug}/index.html`),
    ...EXPECTED_BLOG_SLUGS.map((slug) => `og/blog-${slug}.png`),
  ];
  for (const rel of required) {
    const full = path.join(distDir, rel);
    if (!fs.existsSync(full)) {
      errors.push(`Missing SEO/blog dist artifact: dist/${rel}`);
    } else if (rel.endsWith('.png')) {
      const size = fs.statSync(full).size;
      if (size < 5000) {
        errors.push(`OG image unexpectedly small (${size} bytes): dist/${rel}`);
      }
    }
  }

  // 2. _headers coverage for GEO/RSS/OG endpoints
  const headersPath = path.join(distDir, '_headers');
  if (fs.existsSync(headersPath)) {
    const headers = fs.readFileSync(headersPath, 'utf8');
    for (const pathRule of ['/llms.txt', '/llms-full.txt', '/rss.xml', '/og/*']) {
      if (!headers.includes(pathRule)) {
        errors.push(`dist/_headers missing rule for ${pathRule}`);
      }
    }
  }

  // 3. robots.txt checks
  const robotsPath = path.join(distDir, 'robots.txt');
  if (fs.existsSync(robotsPath)) {
    const robots = fs.readFileSync(robotsPath, 'utf8');
    for (const bot of [
      'OAI-SearchBot',
      'Claude-SearchBot',
      'PerplexityBot',
      'Sitemap: https://oneshell.sh/sitemap-index.xml',
    ]) {
      if (!robots.includes(bot)) {
        errors.push(`dist/robots.txt missing expected entry: ${bot}`);
      }
    }
  }

  // 4. Per-page SEO, meta, canonical, RSS alternate, and JSON-LD checks
  const htmlFiles = walk(distDir).filter((f) => f.endsWith('.html'));
  for (const htmlFile of htmlFiles) {
    const rel = path.relative(root, htmlFile).split(path.sep).join('/');
    const html = fs.readFileSync(htmlFile, 'utf8');
    const is404 = path.basename(htmlFile) === '404.html';
    const jsonLdRaw = extractJsonLdBlocks(html);

    if (is404) {
      if (jsonLdRaw.length > 0) {
        errors.push(`dist/404.html must not emit JSON-LD (found ${jsonLdRaw.length})`);
      }
      continue;
    }

    const h1Count = (html.match(/<h1\b/gi) ?? []).length;
    if (h1Count !== 1) {
      errors.push(`${rel}: expected exactly 1 <h1>, found ${h1Count}`);
    }

    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    if (!titleMatch) {
      errors.push(`${rel}: missing <title>`);
    } else {
      const titleLen = titleMatch[1].trim().length;
      if (titleLen < 10 || titleLen > 75) {
        errors.push(`${rel}: <title> length ${titleLen} outside 10..75 (${titleMatch[1].trim()})`);
      }
    }

    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
    if (!descMatch) {
      errors.push(`${rel}: missing meta description`);
    } else {
      const descLen = descMatch[1].trim().length;
      if (descLen < 55 || descLen > 175) {
        errors.push(`${rel}: meta description length ${descLen} outside 55..175`);
      }
    }

    const expectedCanonical = expectedCanonicalForHtml(distDir, htmlFile);
    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
    if (!canonicalMatch) {
      errors.push(`${rel}: missing canonical link`);
    } else if (canonicalMatch[1] !== expectedCanonical) {
      errors.push(`${rel}: canonical ${canonicalMatch[1]} !== expected ${expectedCanonical}`);
    }

    for (const metaKey of [
      'property="og:title"',
      'property="og:description"',
      'property="og:url"',
      'property="og:image"',
      'name="twitter:card"',
      'type="application/rss+xml"',
    ]) {
      if (!html.includes(metaKey)) {
        errors.push(`${rel}: missing head metadata ${metaKey}`);
      }
    }

    if (jsonLdRaw.length === 0) {
      errors.push(`${rel}: expected at least 1 application/ld+json block`);
    }
    const foundTypes = new Set();
    for (let i = 0; i < jsonLdRaw.length; i++) {
      try {
        const parsed = JSON.parse(jsonLdRaw[i]);
        collectTypes(parsed, foundTypes);
      } catch (err) {
        errors.push(`${rel}: invalid JSON-LD block #${i + 1}: ${err.message}`);
      }
    }

    if (rel.startsWith('dist/blog/') && rel !== 'dist/blog/index.html') {
      if (!html.includes('property="og:type" content="article"')) {
        errors.push(`${rel}: missing og:type="article"`);
      }
      if (!foundTypes.has('BlogPosting')) {
        errors.push(`${rel}: missing BlogPosting JSON-LD`);
      }
      if (!foundTypes.has('BreadcrumbList')) {
        errors.push(`${rel}: missing BreadcrumbList JSON-LD`);
      }
    }

    if (rel === 'dist/docs/index.html') {
      if (!foundTypes.has('FAQPage')) {
        errors.push(`${rel}: missing FAQPage JSON-LD`);
      }
      if (!html.includes('id="faq"')) {
        errors.push(`${rel}: missing id="faq" section`);
      }
    }

    if (rel === 'dist/benchmarks/index.html') {
      if (!foundTypes.has('Dataset')) {
        errors.push(`${rel}: missing Dataset JSON-LD`);
      }
      if (!html.includes('benchmarks-summary.json')) {
        errors.push(`${rel}: missing benchmarks-summary.json reference`);
      }
    }
  }

  // 5. RSS feed validation
  const rssPath = path.join(distDir, 'rss.xml');
  if (fs.existsSync(rssPath)) {
    const rss = fs.readFileSync(rssPath, 'utf8');
    if (!rss.includes('<rss version="2.0"') || !rss.includes('<channel>')) {
      errors.push('dist/rss.xml missing RSS 2.0 channel wrapper');
    }
    for (const slug of EXPECTED_BLOG_SLUGS) {
      const expectedLink = `<link>https://oneshell.sh/blog/${slug}</link>`;
      if (!rss.includes(expectedLink)) {
        errors.push(`dist/rss.xml missing canonical item link: ${expectedLink}`);
      }
    }
    if (/https:\/\/oneshell\.sh\/blog\/[^<]+\/<\/link>/.test(rss)) {
      errors.push('dist/rss.xml contains trailing-slash blog URL');
    }
  }

  // 6. llms-full.txt validation
  const llmsFullPath = path.join(distDir, 'llms-full.txt');
  if (fs.existsSync(llmsFullPath)) {
    const llmsFull = fs.readFileSync(llmsFullPath, 'utf8');
    if (Buffer.byteLength(llmsFull, 'utf8') < 5000) {
      errors.push('dist/llms-full.txt unexpectedly short (< 5000 bytes)');
    }
    for (const slug of EXPECTED_BLOG_SLUGS) {
      if (!llmsFull.includes(`https://oneshell.sh/blog/${slug}`)) {
        errors.push(`dist/llms-full.txt missing blog URL for ${slug}`);
      }
    }
    for (const marker of ['## Frequently asked questions', '## Blog articles', 'oils.pub']) {
      if (!llmsFull.includes(marker)) {
        errors.push(`dist/llms-full.txt missing expected marker: "${marker}"`);
      }
    }
  }

  // 7. Sitemap validation for blog routes and absence of /404
  const sitemapPath = path.join(distDir, 'sitemap-0.xml');
  if (fs.existsSync(sitemapPath)) {
    const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
    if (sitemapXml.includes('/404')) {
      errors.push('dist/sitemap-0.xml must not include /404');
    }
    for (const expectedUrl of [
      'https://oneshell.sh/blog',
      ...EXPECTED_BLOG_SLUGS.map((s) => `https://oneshell.sh/blog/${s}`),
    ]) {
      if (!sitemapXml.includes(`<loc>${expectedUrl}</loc>`)) {
        errors.push(`dist/sitemap-0.xml missing URL: ${expectedUrl}`);
      }
      if (sitemapXml.includes(`<loc>${expectedUrl}/</loc>`)) {
        errors.push(`dist/sitemap-0.xml contains trailing-slash URL: ${expectedUrl}/`);
      }
    }
  }

  // 8. Markdown blog and FAQ content hygiene
  const contentDir = path.join(srcDir, 'content');
  const proseFiles = [
    ...walk(contentDir).filter((f) => f.endsWith('.md')),
    path.join(srcDir, 'data', 'faq.ts'),
  ].filter((f) => fs.existsSync(f));
  const bannedTerms = [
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
  for (const proseFile of proseFiles) {
    const rel = path.relative(root, proseFile).split(path.sep).join('/');
    const text = fs.readFileSync(proseFile, 'utf8');
    if (text.includes('\u2014')) {
      errors.push(`Forbidden em-dash in ${rel}`);
    }
    if (text.includes(' \u2013 ')) {
      errors.push(`Forbidden spaced en-dash in ${rel}`);
    }
    if (/OSHB\s+v8\b/i.test(text) || /BYTECODE_CACHE_VERSION\s*=\s*8\b/.test(text)) {
      errors.push(`Stale OSHB v8 cache version in ${rel} (live osh is v10)`);
    }
    for (const re of bannedTerms) {
      const m = text.match(re);
      if (m) {
        errors.push(`Forbidden copy term "${m[0]}" in ${rel}`);
      }
    }
  }

  // 9. IndexNow key, header rule, and dry-run checks for IndexNow & GSC scripts
  const siteTsPath = path.join(srcDir, 'data', 'site.ts');
  if (fs.existsSync(siteTsPath)) {
    const siteSrc = fs.readFileSync(siteTsPath, 'utf8');
    const keyMatch = siteSrc.match(/export const INDEXNOW_KEY = '([^']+)'/);
    if (!keyMatch || !/^[a-f0-9]{32}$/.test(keyMatch[1])) {
      errors.push('src/data/site.ts must export a 32-char lowercase hex INDEXNOW_KEY');
    } else {
      const indexNowKey = keyMatch[1];
      const keyFile = path.join(distDir, `${indexNowKey}.txt`);
      if (!fs.existsSync(keyFile)) {
        errors.push(`Missing IndexNow key file: dist/${indexNowKey}.txt`);
      } else if (fs.readFileSync(keyFile, 'utf8').trim() !== indexNowKey) {
        errors.push(`dist/${indexNowKey}.txt content does not match INDEXNOW_KEY`);
      }
      if (fs.existsSync(headersPath)) {
        const headers = fs.readFileSync(headersPath, 'utf8');
        if (!headers.includes(`/${indexNowKey}.txt`)) {
          errors.push(`dist/_headers missing rule for /${indexNowKey}.txt`);
        }
      }
      const indexNowScript = path.join(root, 'scripts', 'submit-indexnow.mjs');
      if (!fs.existsSync(indexNowScript)) {
        errors.push('Missing scripts/submit-indexnow.mjs');
      } else {
        try {
          const out = execFileSync('node', [indexNowScript, '--dry-run'], { cwd: root, encoding: 'utf8' });
          if (!out.includes(`https://oneshell.sh/${indexNowKey}.txt`)) {
            errors.push('scripts/submit-indexnow.mjs --dry-run missing expected keyLocation');
          }
          if (!out.includes('https://oneshell.sh/blog/introducing-oneshell')) {
            errors.push('scripts/submit-indexnow.mjs --dry-run missing blog URL from sitemap');
          }
        } catch (err) {
          errors.push(`scripts/submit-indexnow.mjs --dry-run failed: ${err.message}`);
        }
      }
    }
  }
  const gscScript = path.join(root, 'scripts', 'submit-gsc.mjs');
  if (!fs.existsSync(gscScript)) {
    errors.push('Missing scripts/submit-gsc.mjs');
  } else {
    try {
      const out = execFileSync('node', [gscScript, '--dry-run'], { cwd: root, encoding: 'utf8' });
      if (!out.includes('sc-domain%3Aoneshell.sh') || !out.includes('sitemap-index.xml')) {
        errors.push('scripts/submit-gsc.mjs --dry-run missing expected property or sitemap URL');
      }
    } catch (err) {
      errors.push(`scripts/submit-gsc.mjs --dry-run failed: ${err.message}`);
    }
  }

  return errors;
}
