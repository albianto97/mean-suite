import { startAnalytics } from './app/analytics';
import './app/install';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { waitForSuite } from './app/health';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

void bootstrapApplicationAfterReady().catch(()=>{
  const title=document.getElementById('boot-title');
  if(title)title.textContent='Avvio non riuscito';
  const info=document.getElementById('boot-info');
  if(info)info.textContent='Ricarica la pagina per riprovare.';
  const retry=document.getElementById('boot-retry');
  if(retry){retry.hidden=false;retry.onclick=()=>location.reload()}
});

async function bootstrapApplicationAfterReady(){
  await waitForSuite();
  await bootstrapApplication(AppComponent, appConfig);
  try { startAnalytics(); } catch { /* Analytics is optional. */ }
}
