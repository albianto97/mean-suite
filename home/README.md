# ALBI Home · sostituzione del vecchio indirizzo

Usa un nuovo repository GitHub con questi quattro file nella radice. Non modificare quello collegato a Render per il gioco.

Importa su Vercel come progetto Other. Il file vercel.json imposta build e cartella dist. Non servono variabili per la prima pubblicazione. Verifica prima il nuovo dominio di prova. Il pulsante di gioco porta direttamente a Render. I link con ?room=ABC123 trasferiscono il codice al gioco. Per evitare interruzioni aspetta che siano terminate le partite prima di spostare il dominio. Le sessioni salvate nel browser non migrano tra domini.

Se vuoi riusare il dominio precedente, assegnalo al nuovo progetto dalla sezione Domains di Vercel solo dopo il collaudo, mantenendo il vecchio progetto per il ripristino. In alternativa condividi direttamente il nuovo dominio.

Quando la suite completa sarà online aggiungi ALBI_URL in Vercel con il suo indirizzo HTTPS e ripeti il deploy. Le sette schede e il login si attiveranno. Non usare l'indirizzo del gioco per questa variabile.
