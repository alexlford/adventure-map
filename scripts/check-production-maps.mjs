import { chromium } from '@playwright/test';
import { maps } from './production-sites.mjs';

// HTML checks cannot see a map that fails to draw, so open each one in a real browser.
const browser = await chromium.launch();
const failures = [];

async function inspect({ url, markers, leaflet }) {
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', error => problems.push(`script error: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error' && /integrity|mixed content/i.test(message.text())) problems.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) problems.push(`HTTP ${response.status()} ${response.url()}`); });
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.locator(markers).first().waitFor({ state: 'attached', timeout: 20000 });
    if (leaflet && await page.locator('.leaflet-pane').first().evaluate(node => getComputedStyle(node).position) !== 'absolute') problems.push('Leaflet stylesheet did not apply');
    return { problems, count: await page.locator(markers).count() };
  } catch (error) {
    return { problems: [...problems, error.message.split('\n')[0]], count: 0 };
  } finally { await page.close(); }
}

for (const map of maps) {
  let result = await inspect(map);
  if (result.problems.length) result = await inspect(map); // one retry for transient network faults
  console.log(`${result.problems.length ? 'FAIL' : 'OK  '} ${map.url}: ${result.count} markers`);
  if (result.problems.length) failures.push({ url: map.url, problems: result.problems });
}
await browser.close();

for (const { url, problems } of failures) {
  console.error(`- ${url}\n    expected: interactive map with markers and no first-party errors\n    observed: ${problems.join('; ')}`);
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=${url}::interactive map failed: ${problems.join('; ').replace(/\s+/g, ' ')}`);
}
if (failures.length) process.exitCode = 1;
