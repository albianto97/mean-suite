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

test('home pubblica, filtri e apertura diretta dopo il login', async ({page})=>{
  await page.goto('/');
  await expect(page.locator('.entry')).toHaveCount(6);
  await expect(page.locator('.feature')).toHaveAttribute('href','https://nomi-cose-citta-weld.vercel.app/');
  await page.getByRole('button',{name:'Giochi'}).click();
  await expect(page.locator('.entry')).toHaveCount(2);
  await page.getByRole('button',{name:'Casa'}).click();
  await expect(page.locator('.entry')).toHaveCount(3);
  await page.getByTestId('project-card-frigo').locator('a').click();
  await expect(page).toHaveURL(/login\?app=frigo/);
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type="password"]').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await expect(page).toHaveURL(/\/frigo$/);
  await expect(page.getByText('Prodotti in casa')).toBeVisible();
});
