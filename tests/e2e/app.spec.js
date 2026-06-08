import { expect, test } from '@playwright/test';

test('loads the visualizer shell without console errors', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  await page.goto('/');

  await expect(page).toHaveTitle('Audio Visualizer');
  await expect(page.getByRole('button', { name: 'Choose audio file' })).toBeVisible();
  await expect(page.locator('#visualizer')).toBeVisible();
  expect(errors).toEqual([]);
});

test('keeps the canvas present across mobile viewport', async ({ page }) => {
  await page.goto('/');
  await page.setViewportSize({ width: 390, height: 844 });

  const box = await page.locator('#visualizer').boundingBox();
  expect(box.width).toBeGreaterThan(300);
  expect(box.height).toBeGreaterThan(400);
});
