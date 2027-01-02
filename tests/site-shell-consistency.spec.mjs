import { test, expect } from '@playwright/test';

const sections = [
  ['/', 'Home'],
  ['/explore/', 'Explore'],
  ['/map/', 'Map'],
  ['/stories/', 'Stories'],
  ['/timeline/', 'Timeline'],
  ['/races/', 'Races'],
  ['/summits/', 'Summits'],
  ['/skiing/', 'Alpine Skiing'],
  ['/nordic/', 'Nordic Skiing'],
  ['/mtb/', 'Mountain Biking']
];

const activitySections = new Map([
  ['/races/', 'Races'],
  ['/summits/', 'Summits'],
  ['/skiing/', 'Alpine Skiing'],
  ['/nordic/', 'Nordic Skiing'],
  ['/mtb/', 'Mountain Biking']
]);

const cleanPath = value => value === '/' ? '/' : value.replace(/\/$/, '');

for (const [path, label] of sections) {
  test(`${label} clean page keeps the shared Adventures shell consistent`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    if (label !== 'Map') {
      await expect(page.locator('footer')).toContainText('Adventure Passport');
      await expect(page.getByRole('navigation', { name: 'Passports' }).locator('a')).toHaveCount(3);
    }

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveCount(1);
    const canonicalHref = await canonical.getAttribute('href');
    const canonicalUrl = new URL(canonicalHref, page.url());
    expect(cleanPath(canonicalUrl.pathname)).toBe(cleanPath(path));
    expect(canonicalUrl.pathname).not.toContain('.html');

    const primary = page.locator('nav[aria-label="Primary navigation"]');
    await expect(primary).toBeVisible();
    for (const item of ['Home','Explore','Map','Stories']) {
      await expect(primary.getByRole('link',{name:item,exact:true})).toHaveCount(1);
    }

    const duplicatePrimaryLinks = await primary.locator('a').evaluateAll(links => {
      const seen = new Set();
      return links.map(link => `${link.textContent.trim()}\u0000${link.getAttribute('href') || ''}`).filter(key => {
        if (seen.has(key)) return true;
        seen.add(key);
        return false;
      });
    });
    expect(duplicatePrimaryLinks).toEqual([]);

    if (activitySections.has(path)) {
      const subnav = page.locator('nav[aria-label="Explore Adventures"]');
      await expect(subnav).toBeVisible();
      for (const item of ['Races','Summits','Alpine Skiing','Nordic Skiing','Mountain Biking','Timeline']) {
        await expect(subnav.getByRole('link',{name:item,exact:true})).toHaveCount(1);
      }
      await expect(subnav.getByRole('link',{name:activitySections.get(path),exact:true})).toHaveAttribute('aria-current','page');
    }
  });
}

test('Explore chapter cards keep their source targets aligned with the clean published routes', async ({ page, request }) => {
  await page.goto('/explore/', { waitUntil: 'domcontentloaded' });
  const expected = [
    ['Races','races.html','/races/'],
    ['Summits','summits.html','/summits/'],
    ['Alpine Skiing','skiing.html','/skiing/'],
    ['Nordic Skiing','nordic.html','/nordic/'],
    ['Mountain Biking','mountain-biking.html','/mtb/'],
    ['Timeline','timeline.html','/timeline/']
  ];

  for (const [name, sourceTarget, publishedPath] of expected) {
    const card = page.locator(`.explore-chapter-grid > a.card[href="${sourceTarget}"]`);
    await expect(card).toHaveCount(1);
    await expect(card.locator('h3')).toContainText(name);
    const response = await request.get(publishedPath);
    expect(response.ok()).toBeTruthy();
  }
});
