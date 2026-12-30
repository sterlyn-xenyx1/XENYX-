# Déploiement officiel sur Cloudflare Workers — XENYX INFINYX PRIME

Ce projet est prêt pour **Cloudflare Workers** (`https://www.xenyxinfinyxprime.workers.dev` et `/admin`), **100 % sans Supabase et sans Firebase**, grâce à :
- **Cloudflare Workers Static Assets** (site public + console `/admin`)
- **Cloudflare D1** (base de données SQLite persistante : produits, commandes, clients, admins, éditeur visuel brouillon/publié, journal d’activités)
- **Cloudflare R2** (stockage des photos produits/site et fichiers privés du Digital Store)
- **Web Crypto API (`PBKDF2-SHA256`)** (mots de passe chiffrés côté serveur, compte principal réservé à `wyxlxstore@gmail.com`)

---

## Étapes de déploiement (une seule fois)

### 1. Installer les outils
Décompressez le ZIP, ouvrez un terminal dans le dossier du projet, puis exécutez :
```bash
npm install
npx wrangler login
```

### 2. Créer la base de données D1
```bash
npx wrangler d1 create xenyx-db
```
Copiez la valeur `database_id` affichée dans le terminal et collez-la dans **`wrangler.toml`** à la place de `REMPLACEZ_PAR_VOTRE_DATABASE_ID`.

Puis créez toutes les tables :
```bash
npx wrangler d1 execute xenyx-db --remote --file=schema.sql
```

### 3. Créer le stockage d’images & fichiers (R2)
```bash
npx wrangler r2 bucket create xenyx-media
```

### 4. Définir votre secret de session (obligatoire)
```bash
npx wrangler secret put SESSION_SECRET
```
*(Collez une longue phrase aléatoire de 32+ caractères.)*

Optionnel — si vous voulez aussi une clé d’accès supplémentaire pour `/admin` :
```bash
npx wrangler secret put ADMIN_ACCESS_KEY
```

### 5. Compiler et déployer sur Cloudflare Workers
```bash
npm run build
npx wrangler deploy
```

> **Astuce sécurité** : avant `npm run build`, vérifiez qu’aucun fichier `.zip` ne se trouve dans le dossier `public/` afin de ne jamais publier votre code source sur le site.

### 6. Première connexion Administrateur
1. Ouvrez `https://xenyxinfinyxprime.workers.dev/admin` (ou votre domaine personnalisé `www.xenyxinfinyxprime.workers.dev/admin`).
2. L’adresse **`wyxlxstore@gmail.com`** est déjà pré-remplie et verrouillée pour la configuration initiale.
3. Choisissez votre mot de passe secret (minimum 8 caractères) : il est immédiatement chiffré dans Cloudflare D1.
4. Les statistiques, ventes et comptes clients démarrent honnêtement à zéro.

---

## Mises à jour suivantes
Pour publier une nouvelle version du site ou du code :
```bash
npm run build
npx wrangler deploy
```
Vos données dans D1 et vos images dans R2 sont conservées intactes.
