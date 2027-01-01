import { test, expect } from '@playwright/test';

test('road bests show one linked result per year and exclude virtual Chicago', async ({page}) => {
  await page.goto('/races/');
  const cards = page.locator('#road-bests details');
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) {
    await card.locator('summary').click();
    const links = card.getByRole('link');
    await expect(links.first()).toBeVisible();
    const years = (await links.allTextContents()).map(text => text.match(/\((\d{4})\)$/)?.[1]);
    expect(years.every(Boolean)).toBeTruthy();
    expect(years).toEqual([...new Set(years)].sort().reverse());
    await expect(card.locator('a[href*="chicago-marathon-virtual"]')).toHaveCount(0);
    await expect(card.getByText('Personal best', {exact:true}).first()).toBeVisible();
  }
});
