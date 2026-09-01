import { expect, test } from '@playwright/test';

test('navigazione mobile e apertura di un modulo', async ({ page }) => {
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type="password"]').fill('AdminBrowser!123');
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByText('Hub progetti')).toBeVisible();

  await page.getByRole('button', { name: 'Apri menu' }).click();
  await expect(page.getByRole('link', { name: 'Admin utenti' })).toBeVisible();
  await page.getByRole('button', { name: 'Chiudi menu' }).click();

  await page.getByTestId('project-card-frigo').locator('a.tile-main').click();
  await expect(page).toHaveURL(/\/frigo$/);
  await expect(page.getByText('Prodotti in casa')).toBeVisible();
  await page.getByRole('button', { name: 'Apri menu' }).click();
  await expect(page.locator('a.drawer-link', { hasText: 'Hub' })).toBeVisible();
});
