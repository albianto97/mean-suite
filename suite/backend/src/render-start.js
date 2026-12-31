// Render supplies the public HTTPS address at runtime, after assigning the domain.
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const env=process.env;
if (env.ALBI_API_ONLY === "1") {
  const url = new URL(env.PUBLIC_URL || env.RENDER_EXTERNAL_URL);
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw Error("PUBLIC_URL deve contenere solo l'origine HTTPS del frontend");
  }
  env.PUBLIC_URL = url.origin;
  env.CORS_ORIGIN = url.origin;
  delete env.ALBI_WEB_DIR;
}
if(env.RENDER_EXTERNAL_URL){
  const origin=new URL(env.RENDER_EXTERNAL_URL);
  if(origin.protocol!=="https:") throw Error("Render richiede un indirizzo HTTPS");
  env.PUBLIC_URL ||= origin.origin;
  env.CORS_ORIGIN ||= new URL(env.PUBLIC_URL).origin;
  if(!/^[a-f0-9]{64}$/i.test(env.MFA_KEY||"")) throw Error("Impostare MFA_KEY con 64 caratteri esadecimali");
}
if(env.SEED_ADMIN_EMAIL || env.SEED_ADMIN_PASSWORD){
  if(!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD) throw Error("Configurazione iniziale admin incompleta");
  env.SEED_ADMIN_PROJECTS ||= "frigo,regali,spese,pingpong,valigia,sanremo,appunti,tombola,segnapunti,dividi,garage,casa,abbonamenti,ricette,serate,obiettivi,prestiti,fantagruppo,dadi,lista";
  const seed=spawnSync(process.execPath,[fileURLToPath(new URL('./seed.js',import.meta.url))],{stdio:['ignore','ignore','pipe']});
  if(seed.status!==0) throw Error("Inizializzazione admin fallita. Verifica Atlas, credenziali iniziali e account esistente.");
  delete env.SEED_ADMIN_EMAIL;
  delete env.SEED_ADMIN_PASSWORD;
  console.log("Admin verificato. Rimuovi le due variabili SEED_ADMIN dal pannello Render.");
}
await import("./server.js");
