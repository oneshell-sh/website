import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dryRun = process.argv.includes('--dry-run');

const siteTsPath = path.join(root, 'src', 'data', 'site.ts');
const siteSrc = fs.readFileSync(siteTsPath, 'utf8');
const keyMatch = siteSrc.match(/export const INDEXNOW_KEY = '([^']+)'/);
if (!keyMatch) {
  console.error('Could not parse INDEXNOW_KEY from src/data/site.ts');
  process.exit(1);
}
const key = keyMatch[1];
if (!/^[a-f0-9]{32}$/.test(key)) {
  console.error(`INDEXNOW_KEY must be 32 lowercase hex characters, got: ${key}`);
  process.exit(1);
}

const sitemapPath = path.join(root, 'dist', 'sitemap-0.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error('Missing dist/sitemap-0.xml; run bun run build first.');
  process.exit(1);
}
const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = Array.from(sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1].trim());
if (urlList.length === 0) {
  console.error('No <loc> URLs found in dist/sitemap-0.xml');
  process.exit(1);
}

const host = 'oneshell.sh';
const endpoint = 'https://api.indexnow.org/indexnow';
const keyLocation = `https://${host}/${key}.txt`;
const payload = { host, key, keyLocation, urlList };

if (dryRun) {
  console.log(`indexnow dry-run`);
  console.log(`endpoint: ${endpoint}`);
  console.log(`keyLocation: ${keyLocation}`);
  console.log(`urls (${urlList.length}):`);
  for (const url of urlList) console.log(`  - ${url}`);
  process.exit(0);
}

async function verifyKeyLocationLive() {
  let lastDetail = 'unknown';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(keyLocation, { cache: 'no-store' });
      const body = (await res.text()).trim();
      if (res.ok && body === key) {
        return;
      }
      lastDetail = `HTTP ${res.status}, body length ${body.length}`;
    } catch (err) {
      lastDetail = err instanceof Error ? err.message : String(err);
    }
    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  throw new Error(`Key file check failed at ${keyLocation}: ${lastDetail}`);
}

await verifyKeyLocationLive();
console.log(`verified live key file: ${keyLocation}`);

const res = await fetch(endpoint, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
  },
  body: JSON.stringify(payload),
});

if (res.status !== 200 && res.status !== 202) {
  const errBody = await res.text();
  console.error(`IndexNow rejected submission: HTTP ${res.status} ${errBody}`);
  process.exit(1);
}

console.log(`IndexNow accepted ${urlList.length} URL(s): HTTP ${res.status}`);
