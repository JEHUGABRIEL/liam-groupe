# TICKET-027 — Tests de bout en bout

Les huit parcours Playwright couvrent les commandes Boutique et OGAB, les transitions admin, les abonnements GFitness, les candidatures et leur revue, ainsi que les contrôles d’accès. Le navigateur utilise Next.js et Spring Boot, avec la base `liam_e2e` sur la branche Neon `test` et une instance Supabase Auth et Storage dédiée lancée dans Docker. Les actions admin sont vérifiées via l’API avec des JWT réellement émis par Supabase.

## Lancement local

Il faut Node.js 22+, Java 21, Maven, un moteur Docker actif et la CLI Supabase 3.7.0. Placez le dépôt `liam-api` à côté du frontend, sur une révision intégrant le TICKET-027. Si nécessaire, indiquez le dossier avec `E2E_BACKEND_DIR` et le chemin d’un exécutable CLI spécifique avec `E2E_SUPABASE_CLI`.

Copiez `.env.e2e.example` vers `.env.e2e` et renseignez la connexion directe du rôle `liam_e2e`. La valeur reste locale et ignorée par Git.

```sh
npm ci
npx playwright install chromium
npm run e2e
npx playwright show-report
```

`npm run e2e -- --list` inventorie les scénarios sans lancer l’infrastructure. Les ports utilisés sont 3207 pour Next.js, 8187 pour Spring Boot et 55321–55322 pour Supabase.

La suite vérifie l’hôte, la base et le rôle Neon avant toute connexion. Un verrou PostgreSQL réservé à la suite empêche deux exécutions simultanées. Les tables métier de la base dédiée sont réinitialisées avant chaque scénario et vidées après la suite. Le projet Docker `liam-test` est jetable. Les comptes `admin@liam-test.local`, `user@liam-test.local` et `second-user@liam-test.local` sont créés à chaque lancement. Les accès Auth et Storage passent par Supabase et l’ouverture du lien WhatsApp est interceptée par Playwright.

## Essai Neon Auth et Object Storage

Le profil de recette utilise Next.js et Spring Boot en local, avec les services Neon hébergés sur la branche temporaire `poc-neon-auth-storage` de staging. Construire d’abord le JAR de la branche backend correspondante avec `mvn -DskipTests package`. Installer Chromium avec Playwright.

Passer à `NEON_POC_ENV_FILE` le chemin d’un fichier JSON conservé hors de Git. Le runner attend les paramètres suivants.

| Paramètres | Valeur attendue |
| --- | --- |
| `E2E_BACKEND_DIR` | Dossier du backend contenant le JAR compilé |
| `E2E_DATABASE_URL` | Connexion directe à la base de la branche temporaire ciblée |
| `NEON_POC_AUTH_URL`, `NEON_POC_STORAGE_URL` | URL Auth et S3 de cette branche |
| `NEON_POC_STORAGE_KEY`, `NEON_POC_STORAGE_SECRET` | Identifiant temporaire de stockage limité à cette branche |
| `NEON_AUTH_COOKIE_SECRET` | Secret du proxy Neon de Next.js |
| `NEON_POC_ACCOUNTS` | Chaîne JSON contenant les adresses fictives `admin`, `user` et `secondUser` |
| `E2E_ACCOUNT_PASSWORD`, `NEON_POC_ADMIN_IDS` | Mot de passe de recette et UUID administrateur autorisé |
| `NEON_POC_EXPIRING_JWT` | JWT réel émis par Neon pour le contrôle de son expiration |

Les comptes fictifs sont confirmés avant la recette automatique. Le test d’expiration utilise le JWT émis par Neon et attend son heure d’expiration si nécessaire. Le runner protège la base temporaire par verrou PostgreSQL et génère le rapport HTML habituel.

```sh
npm run e2e:neon
npx playwright show-report
```

## GitHub Actions

Le workflow se déclenche sur les PR internes et les lancements manuels. Configurez `E2E_DATABASE_URL` dans les secrets Actions du dépôt frontend. Si le dépôt backend est privé, configurez aussi `E2E_BACKEND_TOKEN` avec un jeton limité à la lecture du contenu de `liam-api`. La variable `E2E_BACKEND_REF` peut suivre `develop` après l’intégration du backend. Le rapport HTML est disponible sous l’artefact `playwright-report` lorsqu’il a été généré.

Les contributions depuis un fork requièrent une branche interne revue pour accéder à la base de test.
