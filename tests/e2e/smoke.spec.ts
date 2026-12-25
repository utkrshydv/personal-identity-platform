import { expect, test } from '@playwright/test';

test('placeholder home page renders and unknown route returns 404', async ({
  page,
}) => {
  const homeResponse = await page.goto('/');
  expect(homeResponse?.status()).toBe(200);
  await expect(
    page.getByRole('heading', { name: 'ReadMyThoughts' })
  ).toBeVisible();

  const notFoundResponse = await page.goto('/this-route-does-not-exist');
  expect(notFoundResponse?.status()).toBe(404);
  await expect(
    page.getByRole('heading', { name: 'Page not found' })
  ).toBeVisible();
});
