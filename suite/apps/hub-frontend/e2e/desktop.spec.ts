import { expect, test, type Page } from '@playwright/test';

const admin = { email: 'admin.browser@albi.test', password: 'AdminBrowser!123' };
const user = { email: 'utente.browser@albi.test', password: 'UtenteBrowser!123' };

async function login(page: Page, account: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill(account.email);
  await page.locator('input[type="password"]').fill(account.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', {name:'Le mie app'})).toBeVisible();
}

async function clearSession(page: Page) {
  await page.context().clearCookies();
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

test('registrazione, permessi amministrativi e flussi principali dei moduli', async ({ page }) => {
  await page.goto('/frigo');
  await expect(page).toHaveURL(/\/login\?app=frigo$/);

  await page.goto('/register');
  await page.getByPlaceholder('email@...').fill(user.email);
  await page.getByPlaceholder('min 8 caratteri').fill(user.password);
  await page.getByRole('button', { name: 'Crea account' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await login(page, user);
  for (const key of ['sanremo', 'regali', 'spese', 'pingpong', 'frigo', 'valigia']) {
    if(['frigo','spese'].includes(key))await page.getByTestId(key==='frigo'?'area-cucina':'area-finanze').locator('.tile-main').click();
    await expect(page.getByTestId(`project-card-${key}`).getByText('Non disponibile')).toBeVisible();
    if(['frigo','spese'].includes(key))await page.getByText('‹ Tutte le app').click();
  }

  await page.goto('/frigo');
  await expect(page).toHaveURL(/\/$/);
  await page.getByTestId('area-cucina').locator('.tile-main').click();
  const frigoCard = page.getByTestId('project-card-frigo');
  await frigoCard.getByRole('button', { name: 'Richiedi accesso' }).click();
  await expect(frigoCard.getByRole('button', { name: 'Richiesta inviata' })).toBeDisabled();

  await clearSession(page);
  await login(page, admin);
  await page.goto('/admin/users');
  const requestRow = page.locator('.request-row').filter({ hasText: user.email });
  await expect(requestRow).toBeVisible();
  await requestRow.getByRole('button', { name: 'Approva' }).click();
  const dialog=page.getByRole('dialog',{name:/Approva|Assegna|Revoca|Promuovi/});
  const confirmAccess=async(password:string)=>{
    await dialog.getByLabel('La tua password amministratore').fill(password);
    await dialog.getByRole('button',{name:'Conferma'}).click();
  };
  await confirmAccess('password non valida');
  await expect(dialog.getByRole('alert')).toContainText('errata');
  await expect(requestRow).toBeVisible();
  await confirmAccess(admin.password);
  await expect(requestRow).toBeHidden();

  const userRow = page.locator(`[data-user-email="${user.email}"]`);
  await expect(userRow).toBeVisible();
  await userRow.locator('summary').click();
  await userRow.getByText('Promuovi ad admin').click();
  await dialog.getByText('Annulla').click();
  await expect(userRow.getByText('Promuovi ad admin')).toBeVisible();
  for (const label of ['Sanremo', 'Sito regali', 'Spese', 'Pingpong', 'Valigia']) {
    const button = userRow.getByRole('button', { name: label, exact: true });
    await button.click();
    await expect(button).not.toHaveClass(/\bon\b/);
    await confirmAccess(admin.password);
    await expect(button).toHaveClass(/\bon\b/);
    await expect(button).toBeEnabled();
  }

  await page.goto('/spese/legenda');
  await page.getByText('＋ Nuova voce').click();
  await page.getByPlaceholder('Amazon').fill('Affitto browser E2E');
  await page.getByPlaceholder('🛒 Acquisti').fill('Casa');
  await page.getByRole('button', { name: 'Crea', exact: true }).click();
  await page.getByPlaceholder('Cerca nella legenda').fill('Affitto browser E2E');
  await expect(page.getByText('Affitto browser E2E',{exact:true})).toBeVisible();

  await clearSession(page);
  await login(page, user);
  for (const key of ['sanremo', 'regali', 'spese', 'pingpong', 'frigo', 'valigia']) {
    if(['frigo','spese'].includes(key))await page.getByTestId(key==='frigo'?'area-cucina':'area-finanze').locator('.tile-main').click();
    await expect(page.getByTestId(`project-card-${key}`).locator('a.tile-main')).toHaveAttribute('href', '/' + key);
    if(['frigo','spese'].includes(key))await page.getByText('‹ Tutte le app').click();
  }

  await page.goto('/frigo');
  await expect(page.getByText('Prodotti in casa')).toBeVisible();
  await page.getByRole('button', { name: 'Nuovo prodotto' }).click();
  await page.getByPlaceholder('Es. Latte intero, Mozzarella, Pasta').fill('Latte browser E2E');
  await page.getByText('Categoria, descrizione e note', {exact:true}).click();
  await page.getByPlaceholder('Es. Confezione da 1 litro, marca X').fill('Prodotto creato dalla UI');
  await page.getByPlaceholder('Es. 2').fill('2');
  await page.getByPlaceholder('Es. 1').fill('1');
  await page.getByPlaceholder('Es. pz, kg, l, confezioni').fill('l');
  await page.getByPlaceholder('Es. Latticini, Verdure, Bevande').fill('Latticini');
  await page.locator('input[type="date"]').fill(new Date(Date.now()+7*86400000).toISOString().slice(0,10));
  await page.getByRole('button', { name: 'Salva prodotto' }).click();
  await expect(page.getByText('Latte browser E2E', { exact: true })).toBeVisible();

  await page.goto('/spese/movimenti/new');
  await page.locator('select[name="description"]').selectOption({
    label: 'Affitto browser E2E — Casa — Secondarie 🟤',
  });
  await page.locator('input[name="amount"]').fill('650');
  await page.locator('textarea[name="notes"]').fill('Movimento creato dalla UI');
  await page.getByRole('button', { name: 'Salva movimento', exact: true }).click();
  await expect(page).toHaveURL(/\/spese\/movimenti$/);
  await expect(page.getByText('Affitto browser E2E', { exact: true })).toBeVisible();
  await expect(page.locator("summary").filter({hasText:"Affitto browser E2E"})).toContainText("650,00");

  await page.goto('/regali/mia-lista');
  await page.getByPlaceholder('Nome prodotto, es. gioco lego').fill('Libro browser E2E');
  await page.getByPlaceholder('Descrizione / note prodotto').fill('Desiderio creato dalla UI');
  await page.getByRole('button', { name: 'Aggiungi prodotto' }).click();
  await expect(page.getByRole('heading', { name: 'Libro browser E2E' })).toBeVisible();

  await page.goto('/valigia/new');
  await page.getByPlaceholder('Weekend in montagna').fill('Viaggio browser E2E');
  await page.getByPlaceholder('Es. Londra').fill('Roma');
  await page.locator('input[type="date"]').fill(new Date(Date.now()+30*86400000).toISOString().slice(0,10));
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.getByRole('button', { name: 'Salva viaggio' }).click();
  await expect(page).toHaveURL(/\/valigia\/[a-f0-9]{24}$/);
  await expect(page.getByRole('heading', { name: 'Viaggio browser E2E' })).toBeVisible();

  await page.goto('/pingpong');
  await expect(page.getByText('Profilo atleta')).toBeVisible();
  await page.getByPlaceholder('Username pubblico').fill('Giocatore Browser');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();
  await expect(page.getByText('Giocatore Browser', { exact: true })).toBeVisible();

  await page.goto('/sanremo');
  await expect(page.getByRole('heading', { name: 'Sanremo' })).toBeVisible();
});

test('Logo desktop e schede con movimento ridotto', async ({page})=>{
  await login(page,admin);
  await expect(page.locator('.hub-btn img')).toHaveCSS('width','106px');
  const tile=page.getByTestId('area-finanze');
  await tile.hover();
  await expect.poll(()=>tile.evaluate(el=>getComputedStyle(el).transform)).toContain('-6)');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(tile).toHaveCSS('transform','none');
  await expect(tile.locator('.symbol')).toHaveCSS('transform','none');
  await page.setViewportSize({width:360,height:800});
  await expect(page.locator('.hub-btn img')).toHaveCSS('width','68px');
});
