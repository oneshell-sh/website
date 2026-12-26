import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dryRun = process.argv.includes('--dry-run');
const siteProperty = process.env.GSC_SITE_PROPERTY || 'sc-domain:oneshell.sh';
const sitemapUrl = process.env.GSC_SITEMAP_URL || 'https://oneshell.sh/sitemap-index.xml';
const requiredScope = 'https://www.googleapis.com/auth/webmasters';
const loginCmd =
  'gcloud auth application-default login --scopes="https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/webmasters"';

function resolveQuotaProject() {
  if (process.env.GSC_QUOTA_PROJECT) return process.env.GSC_QUOTA_PROJECT;
  const adcPath =
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    path.join(os.homedir(), '.config', 'gcloud', 'application_default_credentials.json');
  try {
    const parsed = JSON.parse(fs.readFileSync(adcPath, 'utf8'));
    return typeof parsed.quota_project_id === 'string' ? parsed.quota_project_id : '';
  } catch {
    return '';
  }
}

const quotaProject = resolveQuotaProject();
const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteProperty)}/sitemaps/${encodeURIComponent(sitemapUrl)}`;

if (dryRun) {
  console.log('gsc dry-run');
  console.log('method: PUT');
  console.log(`endpoint: ${endpoint}`);
  console.log(`siteProperty: ${siteProperty}`);
  console.log(`sitemapUrl: ${sitemapUrl}`);
  console.log(`quotaProject: ${quotaProject || '(none)'}`);
  console.log(`requiredScope: ${requiredScope}`);
  process.exit(0);
}

let token = process.env.GSC_ACCESS_TOKEN || '';
if (!token) {
  try {
    token = execFileSync('gcloud', ['auth', 'application-default', 'print-access-token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    console.error('Could not obtain Google ADC token. Run once:');
    console.error(`  ${loginCmd}`);
    process.exit(2);
  }
}

const tokenInfoRes = await fetch('https://oauth2.googleapis.com/tokeninfo', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ access_token: token }),
});
if (!tokenInfoRes.ok) {
  console.error(`Token check failed (HTTP ${tokenInfoRes.status}). Re-authenticate with:`);
  console.error(`  ${loginCmd}`);
  process.exit(2);
}
const tokenInfo = await tokenInfoRes.json();
const scopes = new Set(String(tokenInfo.scope || '').split(/\s+/).filter(Boolean));
if (!scopes.has(requiredScope)) {
  console.error(`Missing required OAuth scope: ${requiredScope}`);
  console.error('Run this command once to grant access, then re-run `bun run gsc`:');
  console.error(`  ${loginCmd}`);
  process.exit(2);
}

const headers = {
  Authorization: `Bearer ${token}`,
};
if (quotaProject) {
  headers['x-goog-user-project'] = quotaProject;
}

const res = await fetch(endpoint, {
  method: 'PUT',
  headers,
});
if (res.status !== 200 && res.status !== 204) {
  const errBody = await res.text();
  console.error(`GSC rejected sitemap submission: HTTP ${res.status} ${errBody}`);
  process.exit(1);
}

console.log(`GSC accepted sitemap ${sitemapUrl} for ${siteProperty}: HTTP ${res.status}`);
