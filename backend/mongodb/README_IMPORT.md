# ALBI demo seed

Contiene dati fittizi per le collection MongoDB del progetto ALBI/mean-suite.

## File

- `albi-demo-seed.json`: JSON unico con metadata + collections.
- `collections/*.json`: un file JSON per ogni collection, utile per import manuale.

## Import manuale con mongoimport

Esempio:

```bash
for f in collections/*.json; do
  c=$(basename "$f" .json)
  mongoimport --db main_project --collection "$c" --file "$f" --jsonArray --mode upsert --upsertFields _id
done
```

## Utenti demo

Email:

- admin@albi.local
- marco@albi.local
- anna@albi.local
- luca@albi.local

Le password hash sono placeholder: se vuoi login reale, crea utenti dall'app oppure sostituisci `passwordHash` con hash bcrypt validi generati dal tuo backend.
