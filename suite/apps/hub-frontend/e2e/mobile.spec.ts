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
  await expect(page.locator('.entry')).toHaveCount(8);
  await expect(page.locator('.feature')).toHaveAttribute('href','http://127.0.0.1:3000/');
  await page.getByRole('button',{name:'Giochi'}).click();
  await expect(page.locator('.entry')).toHaveCount(3);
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

test('conto, acquisto e doppio a 360 px',async({page})=>{
  await page.setViewportSize({width:360,height:800});
  page.setDefaultTimeout(10000);
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type=password]').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await expect(page.getByText('Hub progetti')).toBeVisible();
  const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.goto('/spese/conti');
  await page.locator('[name=name]').fill('Casa');
  await page.locator('[name=cash]').fill('500');
  await page.getByText('Crea conto',{exact:true}).click();
  await page.locator('[name=kind]').selectOption('Investi');
  await page.locator('[name=label]').fill('Fondo');
  await page.locator('[name=amount]').fill('120');
  await page.getByText('Registra',{exact:true}).click();
  await expect(page.locator('.spotlight')).toContainText('380,00');
  await fits();
  await page.goto('/pingpong/matches/double/new');
  const selects=page.locator('.studio select');
  await expect(selects.first().locator('option').nth(4)).toBeAttached();
  for(let i=0;i<4;i++)await selects.nth(i).selectOption({index:i+1});
  await selects.nth(4).selectOption({index:0});
  await page.locator('.studio input').first().fill('11');
  await page.getByText('Salva partita',{exact:true}).click();
  await expect(page.locator('.studio [role=status]')).toContainText('Vince');
  await fits();
  await page.locator('.studio a').click();
  await expect(page.locator('.studio .line')).toHaveCount(2);
  await fits();
});

test('Appunti, avviso privato, completamento e filtro per categoria',async({page})=>{
  await page.setViewportSize({width:360,height:800});
  page.setDefaultTimeout(10000);
  await page.goto('/login?app=appunti');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type=password]').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await page.getByText('+ Nuovo appunto',{exact:true}).click();
  await page.locator('[name=title]').fill('Promemoria prova');
  await page.locator('[name=body]').fill('Testo privato di prova');
  await page.locator('[name=due]').fill('2025-01-03T11:00');
  await page.getByText('Salva appunto',{exact:true}).click();
  await expect(page.locator('.sheet.late h2')).toHaveText('Promemoria prova');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.goto('/notifiche');
  await expect(page.locator('article').filter({hasText:'Promemoria prova'})).toHaveCount(1);
  await page.getByText('Apri Appunti',{exact:true}).first().click();
  await expect(page.locator('[name=title]')).toHaveValue('Promemoria prova');
  await page.getByText('Annulla',{exact:true}).click();
  await page.getByText('Completa',{exact:true}).click();
  await page.getByText('Conclusi',{exact:true}).click();
  await expect(page.locator('.sheet h2')).toHaveText('Promemoria prova');
  await page.goto('/spese/movimenti/new');
  await page.locator("select[name=scope]").selectOption("base");
  await expect(page.locator("select[name=description] option")).toHaveCount(70);
  await page.locator("select[name=scope]").selectOption("extra");
  await page.locator('select[name=category]').selectOption({label:'🐾 Animali'});
  await page.locator('[name=query]').fill('veter');
  await expect(page.locator('select[name=description] option:checked')).toContainText('Veterinario');
});

test('Tombola a 360 px, cartelle, PDF, estrazione e annullamento',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/login?app=tombola');
 await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
 await page.locator('input[type=password]').fill('AdminBrowser!123');
 const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
 await click('Entra');
 await click('Genera 500 cartelle');
 const file=page.waitForEvent('download');
 await click('Stampa PDF cartelle');
 expect((await file).suggestedFilename()).toBe('cartelle-tombola.pdf');
 await click('Crea nuova partita');
 await click('Estrai casuale');
 await expect(page.locator('.recent-numbers strong')).toHaveCount(1);
 await page.getByPlaceholder('Codice cartella, es. 27').fill('27');
 await click('Mostra cartella');
 await expect(page.locator('.ticket-cell')).toHaveCount(27);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
 await click('Annulla ultimo');
 await expect(page.locator('.recent-numbers strong')).toHaveCount(0);
 page.once('dialog',d=>d.accept());
 await click('Concludi');
 await expect(page.getByText('Crea nuova partita')).toBeVisible();
});
