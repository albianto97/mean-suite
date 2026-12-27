# ALBI · Prima pubblicazione di prova

Il repository mean-suite ha avvia.mjs, suite, gioco e home alla radice. Il Blueprint da selezionare è render.yaml alla radice. Il servizio usa suite come cartella di lavoro. La home dopo il login, le otto app e le API saranno sullo stesso dominio. Il gioco mantiene il suo servizio separato. Per questa fase Vercel è facoltativo.

## 1. WebStorm

Salva le modifiche locali in un commit. Parti da master aggiornato su un nuovo ramo, ad esempio albi-render. Se parti dal commit 8958c07 senza altre modifiche puoi usare la patch incrementale ALBI-8958c07.patch tenendola fuori dal repository. Dal terminale nella radice, con la patch nella cartella superiore, esegui

```bash
git apply --check ../ALBI-8958c07.patch
git apply ../ALBI-8958c07.patch
git status --short
```

Procedi al secondo comando solo se il primo riesce. Se hai già aggiornamenti locali, confronta lo ZIP in una cartella separata. In alternativa alla patch, copia dal pacchetto completo render.yaml, RENDER.md, suite/Dockerfile, suite/backend/src, suite/backend/test, suite/apps/hub-frontend/src, suite/apps/hub-frontend/e2e e home/index.html. Non aggiungere una seconda cartella ALBI nel repository. Non sovrascrivere .git, .locale, file .env o configurazioni personali.

Per rigenerare il frontend dopo una patch, dalla radice esegui

```bash
npm --prefix suite/apps/hub-frontend ci
npm --prefix suite/apps/hub-frontend run build -- --configuration production
node avvia.mjs
```

Verifica la demo su localhost:8080. Controlla i file prima del commit ed escludi dati locali, password, chiavi, node_modules e dist. Porta le modifiche testate su master prima della sincronizzazione con Render.

## 2. MongoDB Atlas

Apri https://cloud.mongodb.com/ e crea un progetto ALBI. Per un primo collaudo usa un cluster gratuito se disponibile, possibilmente in Europa. Crea un utente database dedicato con readWrite sul solo database albi. Conserva la password in un gestore privato. Da Connect, Drivers, Node.js ricava l’URI con il database /albi prima del punto interrogativo. Sostituisci i segnaposto e codifica i caratteri speciali delle credenziali. Il database si popola al primo avvio. Non importare utenti o password della demo.

## 3. Render

Su https://dashboard.render.com/ scegli New e Blueprint, collega albianto97/mean-suite, ramo master. Usa render.yaml alla radice. Verifica prima di confermare che sia previsto solo albi-suite a Francoforte, piano free per collaudo, senza servizi a pagamento. Se esiste già un servizio per la suite, controlla il suo collegamento prima di crearne un altro. Non toccare quello di Nomi Cose Città.

Inserisci esclusivamente nel pannello privato di Render

- MONGO_URI con l’URI Atlas completo
- MFA_KEY con 64 caratteri esadecimali casuali. Generala localmente con il comando sotto e conservala al sicuro anche per i futuri deploy
- SEED_ADMIN_EMAIL con il tuo indirizzo
- SEED_ADMIN_PASSWORD con una password temporanea univoca di almeno 16 caratteri

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Non incollare queste informazioni in chat, nei file del progetto o negli screenshot. Il Blueprint genera le due chiavi JWT. Il server ricava PUBLIC_URL e CORS_ORIGIN dal dominio assegnato da Render. Se usi un dominio personalizzato imposta entrambe alla nuova origine HTTPS senza slash finale.

Appena esiste il servizio, da Connect, Outbound copia gli intervalli in uscita indicati per il servizio. In Atlas aggiungili alla IP Access List del progetto. Non aprire la rete a tutti. Se il primo avvio era in attesa di Atlas, rilancia il deploy dopo l’aggiornamento della lista.

## 4. Controlli

Visita /health e controlla che ok sia true. Accedi con il primo amministratore e verifica le otto app. Rimuovi entrambe le variabili SEED_ADMIN dal pannello e ridistribuisci. Verifica di nuovo l’accesso. L’avvio non sovrascrive né promuove account esistenti. Non rigenerare MFA_KEY. Il deploy automatico dei commit è disattivato. Per i futuri aggiornamenti controlla prima il ramo e avvia il deploy manualmente.

Prima dell’uso continuativo collauda i permessi con un secondo utente, i backup con ripristino, SMTP o Brevo, le notifiche e il collegamento al gioco. Il piano gratuito può sospendere il server e ritardare i promemoria. Valuta il piano sempre attivo solo dopo il collaudo. La demo locale usa un database diverso da Atlas.

Documentazione ufficiale
- https://render.com/docs/blueprint-spec
- https://render.com/docs/outbound-ip-addresses
- https://render.com/docs/free
- https://www.mongodb.com/docs/atlas/security/ip-access-list/
