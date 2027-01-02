import dns from 'node:dns/promises';
import tls from 'node:tls';
import { sites } from './production-sites.mjs';

// PRODUCTION_ORIGIN limits the run to one site, e.g. https://adventures.alexlford.com
const only = process.env.PRODUCTION_ORIGIN?.replace(/\/$/, '');
const freshnessWaitMs = Number(process.env.FRESHNESS_WAIT_SECONDS || 0) * 1000;
const certificateFailDays = 14; // GitHub Pages and Squarespace normally renew about 30 days ahead.
const headers = { 'user-agent': 'alex-ford-adventures-production-smoke/2.0' };
const selected = sites.filter(site => !only || site.origin === only);
const failures = [];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const fail = (url, expected, observed, cause) => failures.push({ url, expected, observed, cause });

async function retry(operation, attempts = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try { return await operation(); }
    catch (error) {
      if (attempt >= attempts) throw error;
      await wait(4000 * attempt);
    }
  }
}

async function get(url, options = {}) {
  return retry(async () => {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000), ...options });
    if (response.status >= 500 || response.status === 429) throw new Error(`HTTP ${response.status}`);
    return response;
  });
}
const reason = error => [error.message, error.cause?.code || error.cause?.message].filter(Boolean).join(': ');

const certificate = host => retry(() => new Promise((resolve, reject) => {
  // Node verifies the chain, validity dates and host name before secureConnect fires.
  const socket = tls.connect({ host, port: 443, servername: host, timeout: 15000 }, () => {
    const { valid_to: validTo } = socket.getPeerCertificate();
    socket.end();
    resolve(Math.floor((new Date(validTo) - Date.now()) / 86400000));
  });
  socket.on('error', reject);
  socket.on('timeout', () => socket.destroy(new Error('TLS handshake timed out')));
}));

async function checkHost(site) {
  const { hostname } = new URL(site.origin);
  try { await retry(() => dns.lookup(hostname)); }
  catch (error) {
    fail(site.origin, 'host name resolves', error.code || error.message, 'DNS record missing or changed at Squarespace Domains');
    return false;
  }
  try {
    const days = await certificate(hostname);
    console.log(`OK   ${hostname}: certificate valid for ${days} more days`);
    if (days < certificateFailDays) fail(site.origin, `certificate valid for at least ${certificateFailDays} days`, `${days} days left`, 'automatic renewal has stalled; re-save the custom domain in the host settings');
  } catch (error) {
    fail(site.origin, 'trusted certificate for this host name', error.code || error.message, 'certificate expired or never issued; re-save the custom domain in the host settings');
    return false;
  }
  if (site.httpRedirect !== false) {
    const plain = `http://${hostname}/`;
    try {
      const response = await get(plain, { redirect: 'manual' });
      const location = response.headers.get('location') || '';
      if (![301, 302, 307, 308].includes(response.status) || !location.startsWith('https://')) {
        fail(plain, 'redirect to https://', `HTTP ${response.status} ${location}`.trim(), '"Enforce HTTPS" is off in the host settings');
      }
    } catch (error) { fail(plain, 'redirect to https://', reason(error), 'host unreachable on port 80'); }
  }
  return true;
}

const normalize = url => url.replace(/\/(?:index\.html)?$/, '');

async function checkFresh(url, body, source) {
  const deadline = Date.now() + freshnessWaitMs;
  let live = body;
  for (;;) {
    const response = await get(source);
    if (!response.ok) { fail(source, 'HTTP 200', `HTTP ${response.status}`, 'repository file moved; update scripts/production-sites.mjs'); return; }
    if (await response.text() === live) return;
    if (Date.now() >= deadline) break;
    await wait(30000);
    live = await (await get(url)).text();
  }
  fail(url, `same content as ${source}`, 'live page differs from main', 'the latest GitHub Pages deployment failed, or is still running');
}

async function checkResource(site, item, isPage, assets) {
  const url = `${site.origin}${item.path}`;
  try {
    const response = await get(url);
    const body = await response.text();
    if (!response.ok) fail(url, 'HTTP 200', `HTTP ${response.status}`, 'page missing from the deployment');
    const expectedUrl = item.final || url;
    if (normalize(response.url) !== normalize(expectedUrl)) fail(url, `final URL ${expectedUrl}`, response.url, 'unexpected redirect');
    if (response.ok && !body.includes(item.text)) fail(url, `content containing "${item.text}"`, `${body.length} characters without it`, 'wrong or empty page deployed');
    if (isPage) {
      const title = body.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() || '';
      if (!title.includes(item.title)) fail(url, `title containing "${item.title}"`, title || '(no title)', 'wrong page deployed');
      if (site.noindex && !/<meta\s+name=["']robots["'][^>]*noindex/i.test(body)) fail(url, 'noindex robots tag', 'tag missing', 'a page was published without the tag that keeps it out of search engines');
      const base = new URL(body.match(/<base[^>]+href=["']([^"']+)/i)?.[1] || '.', response.url);
      const markup = body.replace(/<script(?![^>]*\bsrc=)[\s\S]*?<\/script>/gi, '');
      for (const [tag] of markup.matchAll(/<(?:script|link|img|iframe)\b[^>]*>/gi)) {
        if (/^<link/i.test(tag) && !/rel=["']?[^"'>]*(?:stylesheet|icon)/i.test(tag)) continue;
        const target = tag.match(/\b(?:src|href)=["']([^"'#]+)/i)?.[1];
        if (!target || target.startsWith('data:')) continue;
        const asset = new URL(target.replaceAll('&amp;', '&'), base);
        if (asset.protocol === 'http:') fail(url, 'HTTPS resources only', asset.href, 'mixed content in the page markup');
        else if (asset.origin === new URL(response.url).origin) assets.set(asset.href, url);
      }
    }
    if (response.ok && item.source) await checkFresh(url, body, item.source);
    console.log(`${!failures.some(failure => failure.url === url) ? 'OK  ' : 'FAIL'} ${url} -> ${response.status} ${response.url}`);
  } catch (error) { fail(url, 'HTTP 200', reason(error), 'host unreachable'); }
}

await Promise.all(selected.map(async site => {
  if (!await checkHost(site)) return;
  const assets = new Map();
  for (const page of site.pages) await checkResource(site, page, true, assets);
  for (const file of site.files) await checkResource(site, file, false, assets);
  const queue = [...assets];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const [asset, page] = queue.shift();
      try {
        const response = await get(asset, { method: 'HEAD' });
        if (!response.ok) fail(asset, `HTTP 200 (used by ${page})`, `HTTP ${response.status}`, 'asset missing from the deployment');
      } catch (error) { fail(asset, `HTTP 200 (used by ${page})`, reason(error), 'asset unreachable'); }
    }
  }));
  console.log(`OK   ${site.origin}: ${assets.size} first-party assets requested`);
}));

if (!selected.length) fail(only, 'a configured site', 'no match', 'PRODUCTION_ORIGIN is not listed in scripts/production-sites.mjs');
if (failures.length) {
  console.error(`\nProduction check failed (${failures.length}):`);
  for (const { url, expected, observed, cause } of failures) {
    console.error(`- ${url}\n    expected: ${expected}\n    observed: ${observed}\n    likely cause: ${cause}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=${url}::expected ${expected}; observed ${observed}; likely cause: ${cause}`);
  }
  process.exitCode = 1;
} else {
  console.log(`\nProduction check passed for ${selected.length} sites.`);
}
