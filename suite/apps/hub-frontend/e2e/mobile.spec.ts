import { expect, test } from '@playwright/test';

test('navigazione mobile e apertura di un modulo', async ({ page }) => {
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type="password"]').fill('AdminBrowser!123');
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('button', {name:'Le mie app'})).toBeVisible();

  await page.getByRole('button', { name: 'Apri menu' }).click();
  await expect(page.getByRole('link', { name: 'Admin utenti' })).toBeVisible();
  await page.getByRole('button', { name: 'Chiudi menu' }).click();

  await page.getByTestId('area-cucina').locator('.tile-main').click();
  await page.getByTestId('project-card-frigo').locator('a.tile-main').click();
  await expect(page).toHaveURL(/\/frigo$/);
  await expect(page.getByText('Prodotti in casa')).toBeVisible();
  await page.getByRole('button', { name: 'Apri menu' }).click();
  await expect(page.locator('a.drawer-link', { hasText: 'Hub' })).toBeVisible();
});

test('home pubblica, filtri e apertura diretta dopo il login', async ({page})=>{
  await page.goto('/');
  await expect(page.locator('.entry')).toHaveCount(14);
  await expect(page.locator('.feature')).toHaveAttribute('href','/nomi-cose-citta');
  await page.getByRole('button',{name:'Giochi'}).click();
  await expect(page.locator('.entry')).toHaveCount(5);
  await page.getByRole('button',{name:'Casa'}).click();
  await expect(page.locator('.entry')).toHaveCount(3);
  await page.getByTestId('area-cucina').locator('.tile-main').click();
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
  await expect(page.getByRole('button', {name:'Le mie app'})).toBeVisible();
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
  await page.getByText('Ponderata e media punti →').click();
  await page.locator('.studio select').first().selectOption('double');
  await expect(page.locator('.standing')).toHaveCount(2);
  await expect(page.getByText('Provvisori',{exact:true})).toBeVisible();
  await fits();
  await page.getByRole('button',{name:'Media punti',exact:true}).click();
  await expect(page.locator('.standing .value b').first()).toHaveText('3,00');
  await fits();
  await page.getByRole('button',{name:'Elo',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Classifica Elo'})).toBeVisible();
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
  await page.getByText("Cerca per nome o categoria").click();
  await page.locator("select[name=scope]").selectOption("base");
  await expect(page.locator("select[name=description] option").nth(12)).toBeAttached();
  await expect(page.locator("select[name=description] option").filter({hasText:"Guadagno"})).toHaveCount(0);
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

test('Accesso e home compatta, menu e preferiti',async({page})=>{
  await page.setViewportSize({width:360,height:800});
  const shot=async(name:string)=>{
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    if(process.env.ALBI_SHOTS) await page.screenshot({path:process.env.ALBI_SHOTS+'/'+name+'.png'});
  };
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.goto('/register');
  await page.getByLabel('Email').waitFor();
  await shot('register');
  await page.goto('/login?app=spese');
  await page.getByText('Continua su').waitFor();
  await button('Cambia tema').click();
  await button("Ghiaccio").click();
  await shot('light');
  await button('Cambia tema').click();
  await button("Antracite").click();
  await page.goto('/login');
  await page.getByLabel('Email').waitFor();
  await button('Mostra password').click();
  await expect(page.locator('#pwd')).toHaveAttribute('type','text');
  await button('Nascondi password').click();
  await shot('login');
  await button('Password dimenticata?').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Email').fill('admin.browser@albi.test');
  await page.locator('#pwd').fill('AdminBrowser!123');
  await page.locator('#pwd').press('Enter');
  await button('Le mie app').waitFor();
  await expect(page.locator('.entry')).toHaveCount(14);
  await expect(page.locator('.smart-widgets,.hero-actions,.bottom-nav')).toHaveCount(0);
  await shot('home');
  await button('Apri menu').click();
  await expect(page.getByRole('link',{name:'Assistente'})).toBeVisible();
  await shot('menu');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link',{name:'Ricerca globale'})).toBeVisible();
  await button('Apri notifiche').click();
  await expect(page.locator('.chat-panel')).toHaveCount(0);
  await expect(page.locator('.notify-panel')).toBeVisible();
  await button('Chiudi notifiche').click();
  await button('Riepilogo').click();
  await page.getByText('La mia settimana').waitFor();
  await shot('week');
  await button('Le mie app').click();
  await page.getByTestId('area-finanze').locator('.tile-main').click();
  const tile=page.getByTestId('project-card-spese');
  await expect(tile.getByRole('link',{name:'Installa Spese'})).toBeVisible();
  await shot('options');
  await button('Aggiungi ai preferiti Spese').click();
  await expect(page.locator('.entry').first()).toHaveAttribute('data-testid','project-card-spese');
  await page.getByText('‹ Tutte le app').click();
  await expect(page.locator('.fast-open a').first()).toHaveAttribute('href','/spese');
  await page.getByTestId('area-finanze').locator('.tile-main').click();
  await button('Rimuovi dai preferiti Spese').click();
  await page.getByText('‹ Tutte le app').click();
  await page.setViewportSize({width:1280,height:840});
  await shot('desktop');
});

test('Accesso con opzioni esterne e verifica in due passaggi',async({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.route('**/api/auth/secure/options',route=>route.fulfill({json:{passkey:true,google:true}}));
  await page.route('**/api/auth/login',route=>route.fulfill({json:{challenge:'test'}}));
  await page.goto('/login');
  await expect(page.getByText('Accedi con passkey')).toBeVisible();
  await expect(page.getByText('Accedi con Google')).toBeVisible();
  await expect(page.locator('.access-box form')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  if(process.env.ALBI_SHOTS) await page.screenshot({path:process.env.ALBI_SHOTS+'/external.png'});
  await page.locator('#email').fill('demo@albi.test');
  await page.locator('#pwd').fill('test');
  await page.getByText('Entra',{exact:true}).click();
  await expect(page.getByLabel('Codice dell’app o di recupero')).toBeVisible();
  await page.getByText('Indietro').click();
  await expect(page.locator('#pwd')).toHaveValue('');
});

test('installazione guidata e richiesta nativa sul telefono', async ({page})=>{
  await page.goto('/login');
  const install=page.getByRole('button',{name:'Installa ALBI'});
  await install.click();
  await expect(page.getByText(/Apri ALBI in Chrome/)).toBeVisible();
  await page.evaluate(()=>{
    const e=Object.assign(new Event('beforeinstallprompt',{cancelable:true}),{
      prompt:async()=>{document.body.dataset['prompt']='shown'},
      userChoice:Promise.resolve({outcome:'accepted'})
    });
    window.dispatchEvent(e);
  });
  await install.click();
  await expect(page.locator('body')).toHaveAttribute('data-prompt','shown');
  await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));
  await expect(install).toHaveCount(0);
});

test('email in pausa, recupero amministrativo e Google rimandato', async ({page})=>{
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Installa ALBI'})).toBeVisible();
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill('nessuno@albi.test');
  await page.getByRole('button',{name:'Password dimenticata?'}).click();
  await expect(page.getByText(/Recupero via email · a breve disponibile/)).toBeVisible();
  await expect(page.getByText('Accedi con Google')).toHaveCount(0);
});

test('avvio lento e ripresa dopo indisponibilità del database',async({page})=>{
  let ready=false;
  await page.route('**/api/status', route=>route.fulfill({
    status:ready?200:503,json:{server:true,database:ready}
  }));
  await page.goto('/login');
  await expect(page.getByText('Stiamo preparando ALBI')).toBeVisible();
  await expect(page.getByText(/Attendiamo il database/)).toBeVisible();
  ready=true;
  await page.getByRole('button',{name:'Riprova'}).click();
  await expect(page.getByPlaceholder('email@...')).toBeVisible();
});

test('aggiornamento rinviabile senza perdere i campi e singolo tentativo di scrittura',async({page})=>{
  await page.addInitScript(()=>{
    const insert=()=>{
      if(!document.head)return;
      const meta=document.createElement('meta');
      meta.name='albi-build';meta.content='aaaaaaaaaaaaaaaa';
      document.head.appendChild(meta);
      observer.disconnect();
    };
    const observer=new MutationObserver(insert);
    observer.observe(document,{subtree:true,childList:true});
    insert();
  });
  await page.route('**/version.json',r=>r.fulfill({json:{build:'bbbbbbbbbbbbbbbb'}}));
  let attempts=0;
  await page.route('**/api/auth/login',r=>{attempts++;return r.fulfill({status:503,json:{}})});
  await page.goto('/login');
  const email=page.getByPlaceholder('email@...');
  await email.fill('test@albi.test');
  await page.getByRole('button',{name:'Più tardi'}).click();
  await expect(email).toHaveValue('test@albi.test');
  await page.locator('input[type=password]').fill('test-offline');
  await page.getByRole('button',{name:'Entra'}).click();
  await expect(page.getByText(/Operazione non confermata/)).toBeVisible();
  await expect(email).toHaveValue('test@albi.test');
  expect(attempts).toBe(1);
});

test('stato dei servizi e sessione conservata se il rinnovo non risponde',async({page})=>{
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type=password]').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await expect(page.getByRole('button',{name:'Le mie app'})).toBeVisible();
  await page.goto('/sicurezza');
  await expect(page.getByText('ALBI Suite · v1.1.0')).toBeVisible();
  await expect(page.getByText('Server e database · operativi')).toBeVisible();
  await page.route('**/api/auth/secure',r=>r.fulfill({status:401,json:{}}));
  await page.route('**/api/auth/refresh',r=>r.fulfill({status:503,json:{}}));
  const refresh=page.waitForResponse('**/api/auth/refresh');
  await page.reload();
  await refresh;
  await expect(page.getByText('ALBI Suite · v1.1.0')).toBeVisible();
  expect(await page.evaluate(()=>!!sessionStorage.getItem('access_token_v1'))).toBe(true);
  await expect(page).toHaveURL(/sicurezza/);
});

test('NCC · profilo ALBI, invito pubblico, QR, rientro e ritorno alla suite', async ({page, browser}) => {
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type="password"]').fill('AdminBrowser!123');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.locator('.feature').click();
  await page.locator('#name').fill('Ada');
  await page.locator('#alias').click();
  await expect(page.locator('#notice')).toContainText('salvato');
  await page.reload();
  await expect(page.locator('#name')).toHaveValue('Ada');
  await page.locator('#new').click();
  await page.locator('#create').click();
  await expect.poll(() => page.locator('#qr').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  const message = new URL((await page.locator('#wa').getAttribute('href'))!).searchParams.get('text')!;
  const link = message.split(' ').pop()!;
  expect(link).toMatch(/^http:\/\/127\.0\.0\.1:4200\/nomi-cose-citta\?room=[A-F0-9]{6}$/);
  const guest = await browser.newPage();
  try {
    await guest.goto(link);
    await expect(guest.locator('#alias')).toBeHidden();
    await guest.locator('#name').fill('Leo');
    await guest.locator('#join').click();
    await expect(page.locator('#game')).toContainText('Leo');
    await guest.reload();
    await expect(guest.locator('#game')).toContainText('Ada');
    await guest.locator('nav a').click();
    await expect(guest.locator('.entry')).toHaveCount(14);
  } finally { await guest.close(); }
});

test('Indietro nella suite, tutorial ripetibile e amministrazione a 360 px', async ({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto('/login');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('input[type="password"]').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await page.getByTestId('area-finanze').locator('.tile-main').click();
  await page.getByTestId('project-card-spese').locator('a.tile-main').click();
  const back=page.locator('albi-back button');
  await expect(page.locator('.bottom-nav')).toHaveCount(0);
  await page.getByText('Vedi tutti',{exact:true}).click();
  await expect(page).toHaveURL(/\/spese\/movimenti$/);
  await page.getByText('＋ Nuovo movimento').click();
  await expect(back).toHaveAccessibleName('Home Spese');
  await back.click();
  await expect(page).toHaveURL(/\/spese$/);
  await page.getByRole('link',{name:'Hub',exact:true}).click();
  await expect(page.getByText('Le mie app',{exact:true})).toBeVisible();
  await page.goto('/spese/dashboard');
  await back.click();
  await expect(page).toHaveURL(/\/spese$/);
  await page.goto('/onboarding');
  for(let n=1;n<5;n++)await page.getByRole('button',{name:'Avanti →'}).click();
  await page.getByRole('button',{name:'Vai alla home'}).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/onboarding');
  await expect(page.getByText('Passaggio 1 di 5')).toBeVisible();
  await page.goto('/admin/dashboard');
  await expect(page.getByText('Utenti totali')).toBeVisible();
  await page.getByText('Gestisci utenti →').click();
  await page.getByLabel('Cerca per email').fill('admin.browser');
  await page.locator('details.account summary').first().click();
  await expect(page.locator('details.account')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await back.click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
});

test('Tema condiviso, riapertura di Spese e menu Frigo',async({page,context})=>{
  await page.goto('/login');
  await page.getByRole('button',{name:'Cambia tema'}).click();
  await page.getByRole('button',{name:'Arancione'}).click();
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('#pwd').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await page.getByRole('button',{name:'Apri menu'}).click();
  await page.getByRole('button',{name:/Impostazioni generali/}).click();
  await page.getByRole('button',{name:'Cambia tema'}).click();
  await page.getByRole('button',{name:'Verde',exact:true}).click();
  await page.getByRole('button',{name:'Chiudi menu'}).click();
  await page.getByTestId('area-finanze').locator('.tile-main').click();
  await page.getByRole('link',{name:'Installa Spese'}).click();
  await expect(page).toHaveURL(/spese\/dashboard\?install=1/);
  const confirm=page.getByRole('button',{name:'Conferma installazione di Spese'});
  await expect(confirm).toBeVisible();
  await page.evaluate(()=>window.dispatchEvent(Object.assign(new Event('beforeinstallprompt',{cancelable:true}),{
    prompt:async()=>document.body.dataset['prompt']='shown',userChoice:Promise.resolve({outcome:'accepted'})
  })));
  await confirm.click();
  await expect(page.locator('body')).toHaveAttribute('data-prompt','shown');
  await expect(page).toHaveURL(/spese\/dashboard$/);
  expect(await page.locator('link[rel=manifest]').getAttribute('href')).toBe('/assets/spese.webmanifest');
  const cookie=(await context.cookies()).find(c=>c.name==='refresh_token');
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.expires).toBeGreaterThan(Date.now()/1000);
  await page.close();
  const next=await context.newPage();
  await next.goto('/spese');
  await expect(next.getByText('Ultimi movimenti')).toBeVisible();
  await expect(next.locator('html')).toHaveAttribute('data-palette','green');
  await next.goto('/frigo/settings');
  await next.getByRole('switch',{name:'Lista spesa'}).click();
  await next.reload();
  await next.getByRole('button',{name:'Apri menu'}).click();
  await expect(next.getByRole('link',{name:'Impostazioni'})).toBeVisible();
  await expect(next.getByRole('link',{name:'Lista spesa'})).toHaveCount(0);
  await next.getByRole('button',{name:'Esci'}).click();
  await expect(next.locator('#pwd')).toBeVisible();
  await next.goto('/frigo');
  await expect(next.locator('#pwd')).toBeVisible();
});

test('Spese installata resta nel modulo e la suite completa resta libera',async({page,context})=>{
  await context.addInitScript(()=>{
    const real=window.matchMedia.bind(window);
    window.matchMedia=q=>real(q==='(display-mode: standalone)'?'all':q);
  });
  await page.goto('/spese?launch=spese');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('#pwd').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await expect(page.getByText('Ultimi movimenti')).toBeVisible();
  await page.getByRole('button',{name:'Apri menu'}).click();
  await expect(page.getByRole('link',{name:'Hub'})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Appunti'})).toHaveCount(0);
  await page.getByRole('link',{name:'Movimenti',exact:true}).click();
  await page.reload();
  await page.getByRole('button',{name:'Home Spese'}).click();
  await expect(page).toHaveURL(/\/spese$/);
  await page.goto('/frigo');
  await expect(page.getByText('Ultimi movimenti')).toBeVisible();
  const suite=await context.newPage();
  await suite.goto('/?launch=suite');
  await suite.getByTestId('area-cucina').locator('.tile-main').click();
  await suite.getByTestId('project-card-frigo').locator('.tile-main').click();
  await expect(suite.getByText('Prodotti in casa')).toBeVisible();
});

test('Segnapunti · mano, modifica, ripresa e condivisione',async({page,context})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto('/login?app=segnapunti');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('#pwd').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  const click=async(name:string)=>page.getByRole('button',{name}).first().click({timeout:10000});
  await click('Pedro');
  await page.getByPlaceholder('Nome 1').fill('Lia');
  await page.getByPlaceholder('Nome 2').fill('Luca');
  await click('Inizia partita');
  await click('Inserisci punti');
  const fill=async(a:string,b:string)=>{
    const fields=page.getByPlaceholder('Punti',{exact:true});
    await fields.first().fill(a);await fields.last().fill(b);
    await click('Vedi anteprima');await click('Conferma mano');
  };
  await fill('104','102');
  await expect(page.getByText('Lia 🏆')).toBeVisible();
  await click('Modifica');await fill('100','102');
  await expect(page.getByText('Luca 🏆')).toBeVisible();
  await expect(page.getByText('Sincronizzato',{exact:true})).toBeVisible();
  await page.reload();
  await click('Storico');await click('Pedro');
  await expect(page.getByText('Luca 🏆')).toBeVisible();
  await page.getByText('Condividi ed esporta').click();
  await click('Genera QR');
  const link=await page.getByRole('link',{name:/Apri tabellone/}).getAttribute('href',{timeout:8000});
  const guest=await context.browser()!.newPage();
  await guest.goto(link!);
  await expect(guest.getByText('Luca',{exact:true})).toBeVisible();
  await click('Revoca link');
  await expect(guest.getByText('Link scaduto o revocato.')).toBeVisible();
  await guest.close();
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(360);
});

test('Spese · correggi senza duplicare il movimento',async({page})=>{
  await page.goto('/login?app=spese');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('#pwd').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  await page.getByText('＋ Nuovo movimento').click();
  await page.locator('[name=amount]').fill('8.25');
  await page.locator('[name=description]').selectOption({index:2});
  await page.getByRole('button',{name:'Carta',exact:true}).click();
  await page.locator('[name=notes]').fill('Test correzione');
  await page.getByRole('button',{name:'Salva movimento'}).click();
  const row=page.locator('details').filter({hasText:'Test correzione'});
  await row.locator('summary').click();
  await row.getByRole('button',{name:/Modifica/}).click();
  await expect(page.locator('[name=notes]')).toHaveValue('Test correzione');
  await expect(page.getByRole('button',{name:'Carta',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.locator('[name=amount]').fill('9.5');
  await page.getByRole('button',{name:'Salva modifiche'}).click();
  await expect(row).toHaveCount(1);
  await expect(row.locator('summary')).toContainText('9,50');
  await row.locator('summary').click();
  await row.getByRole('button',{name:'Duplica'}).click();
  await expect(page.locator('[name=notes]')).toHaveValue('Test correzione');
  await page.getByRole('button',{name:'Salva movimento'}).click();
  await expect(row).toHaveCount(2);
});

test('Segnapunti · zero esatto e recupero dopo assenza di rete',async({page,context})=>{
  await page.goto('/login?app=segnapunti');
  await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
  await page.locator('#pwd').fill('AdminBrowser!123');
  await page.getByRole('button',{name:'Entra'}).click();
  const click=async(name:string)=>page.getByRole('button',{name}).first().click({timeout:10000});
  await click('Freccette');await page.getByLabel('Partenza').fill('12');
  await click('Inizia partita');
  await expect(page.getByText('Sincronizzato',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await click('Inserisci punti');
  const fields=page.getByPlaceholder('Punti',{exact:true});
  await fields.first().fill('15');await fields.last().fill('4');
  await click('Vedi anteprima');await click('Conferma mano');
  await expect(page.locator('.boards strong')).toHaveText(['12','8']);
  await expect(page.getByText(/Salvataggio locale/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText('Sincronizzato',{exact:true})).toBeVisible();
  await page.reload();await click('Riprendi');
  await expect(page.locator('.boards strong')).toHaveText(['12','8']);
});

test('Secret Santa · scambi in serata e carte personalizzate',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/login?app=regali');
 await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
 await page.locator('#pwd').fill('AdminBrowser!123');
 await page.getByRole('button',{name:'Entra'}).click();
 await page.locator('.santa-banner').click();
 await page.getByText('In serata',{exact:true}).click();
 await page.getByLabel(/Nomi al tavolo/).fill('Mia, Luca, Vale');
 await page.getByLabel(/Usa le 24/).uncheck();
 await page.getByLabel(/Le vostre frasi/).fill('Scambia con il vicino');
 await page.getByText('Pesca la prima carta').click();
 await expect(page.getByText('Scambia con il vicino')).toBeVisible();
 for(let i=0;i<2;i++)await page.getByRole('button',{name:/Prossimo turno/}).click();
 await page.getByText('Concludi la serata').click();
 await expect(page.getByText('Ora aprite i regali!')).toBeVisible();
 expect(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(360);
});
test('Dividi spese · ripartizione, salvataggio e rimborso',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/login?app=dividi');
 await page.getByPlaceholder('email@...').fill('admin.browser@albi.test');
 await page.locator('#pwd').fill('AdminBrowser!123');
 await page.getByRole('button',{name:'Entra'}).click();
 await page.getByPlaceholder('Viaggio o gruppo').fill('Cena di prova');
 await page.getByLabel(/Persone separate/).fill('Mia, Luca, Vale');
 await page.getByText('Crea',{exact:true}).click();
 await page.getByText('＋ Spesa',{exact:true}).click();
 await page.getByLabel('Nome',{exact:true}).fill('Pizze');
 await page.getByLabel('Importo €').fill('30');
 await page.getByText('Salva',{exact:true}).click();
 await expect(page.getByText(/Segna rimborso/)).toHaveCount(2);
 await page.reload();
 await expect(page.getByText(/Segna rimborso/)).toHaveCount(2);
 page.once('dialog',d=>d.accept());
 await page.getByText(/Segna rimborso/).first().click();
 await expect(page.getByText(/Segna rimborso/)).toHaveCount(1);
 expect(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(360);
});
