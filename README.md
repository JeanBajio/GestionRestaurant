# Vary&Co — Gestion d'un petit restaurant

Application web de gestion des commandes et des additions d'un petit restaurant.
Le front est en **React + Vite**, l'API en **Node.js + Express**, le temps réel en **Socket.IO** et la base en **MySQL / MariaDB**.

L'application est pensée pour fonctionner en local, sur le réseau du restaurant.

## Fonctionnalités

- **Serveur** : plan de salle, prise de commande par catégorie, envoi en cuisine, notification lorsqu'un plat est prêt, passage de la commande en « servie ».
- **Cuisinier** : réception des commandes en temps réel, statuts *reçue → en préparation → prête*, signalement d'un article épuisé.
- **Caissier** : addition par table, remise, taxe, encaissement (espèces / mobile money / carte), reçu imprimable, historique et recettes.
- **Admin** : tableau de bord, carte et plats du jour, photos des articles, tables, personnel (validation des comptes et attribution des rôles), journal d'audit, revenus.
- **Temps réel** : les écrans concernés se mettent à jour automatiquement via Socket.IO (cuisine, caisse, serveur, admin), sans actualisation manuelle.
- **Sécurité** : mots de passe hachés avec bcrypt, authentification JWT, contrôle d'accès par rôle côté serveur, journal d'audit des actions sensibles.

## Stack technique

| Partie | Technologies |
| --- | --- |
| Frontend | React 19, Vite 7, TypeScript, React Router, React Hook Form, Zod, Socket.IO Client, Tailwind CSS |
| Backend | Node.js, Express 4, Socket.IO, JWT, bcrypt, Multer, Sharp, PDFKit |
| Base de données | MySQL 8 / MariaDB (utf8mb4) |
| Tests | Jest |

## Structure du projet

```text
restaurant-app/
├── client/                 # Application React + Vite
│   ├── app/                # Styles globaux
│   ├── components/         # Interface (écrans, composants)
│   ├── lib/                # Client API, contexte d'authentification
│   └── public/             # Ressources statiques
├── server/                 # API Express + Socket.IO
│   ├── src/
│   │   ├── config/         # Base de données et variables d'environnement
│   │   ├── controllers/    # Couche HTTP
│   │   ├── middleware/     # Auth, rôles, upload
│   │   ├── models/         # Accès aux données
│   │   ├── routes/         # Routes de l'API
│   │   ├── services/       # Règles métier
│   │   └── sockets/        # Authentification et salons Socket.IO
│   ├── uploads/items/      # Images des articles
│   └── tests/
├── database/               # schema.sql et seed.sql
├── docs/                   # Documentation et plan de migration
└── package.json            # Scripts racine
```

## Prérequis

- **Node.js 20 ou plus** et npm
- **MySQL 8** ou **MariaDB** (XAMPP / WAMP fonctionnent très bien)
- Un terminal

## Installation

### 1. Base de données

> ⚠️ `database/schema.sql` commence par `DROP DATABASE IF EXISTS restaurant_db;`.
> Il recrée entièrement la base et **efface les données existantes**.

Avec le client MySQL en ligne de commande :

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Sous XAMPP / WAMP, ouvrez **phpMyAdmin** et importez `database/schema.sql`, puis `database/seed.sql`.

> `database/seed.sql` est **idempotent** : il peut être rejoué sur une base déjà peuplée sans créer de doublons ni modifier les comptes, tables, catégories, articles, commandes ou paiements existants.
> Il est conçu pour une base fraîche créée par `database/schema.sql`. Ne l'importez pas sur une base de production contenant de vraies données.

### 2. API (backend)

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Adaptez si besoin les variables dans `server/.env` :

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=restaurant_db
DB_USER=root
DB_PASSWORD=
# Connexion utilisée par Prisma (introspection et prisma db push)
DATABASE_URL="mysql://root@127.0.0.1:3306/restaurant_db"
JWT_SECRET=change_this_secret
JWT_EXPIRES_IN=12h
CLIENT_URL=http://localhost:5173
UPLOAD_PATH=uploads
GOOGLE_CLIENT_ID=
```

L'API démarre sur <http://localhost:5000>. Vérification rapide : `GET /health` renvoie `{"ok":true}`.

### 3. Interface (frontend)

Dans un second terminal :

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

L'interface est disponible sur <http://localhost:5173>.
Le fichier `client/.env.example` contient :

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=
```

### 4. Tout installer depuis la racine (optionnel)

```bash
npm run install:all
```

## Comptes de démonstration

Après import de `database/seed.sql`, **24 comptes** sont disponibles. Les serveurs, cuisiniers et caissiers se créent normalement depuis l'écran d'inscription, puis sont validés par l'administrateur dans **Personnel** ; ce seed les crée directement pour couvrir tous les rôles et tous les statuts.

### Comptes actifs

| Nom | E-mail de connexion | Rôle | Mot de passe |
| --- | --- | --- | --- |
| Andry Randria | `admin@varyco.mg` | Administrateur | `admin1234` |
| Fanja Randrianasolo | `fanja@varyco.mg` | Administrateur | `demo1234` |
| Miora Rakoto | `serveur@varyco.mg` | Serveur | `demo1234` |
| Tahiry Andriamihaja | `tahiry@varyco.mg` | Serveur | `demo1234` |
| Norlande Rakoto | `norlande@varyco.mg` | Serveur | `demo1234` |
| Rabe lafaratra | `rabe@varyco.mg` | Serveur | `Rabe2026!` |
| Randria Andrianarivo | `randria@varyco.mg` | Serveur | `demo1234` |
| Njaka Rasoanaivo | `njaka@varyco.mg` | Serveur | `demo1234` |
| Fara Ramanantsoa | `fara@varyco.mg` | Serveur | `demo1234` |
| Haja Rakoto | `haja@varyco.mg` | Serveur | `demo1234` |
| Hery Rabe | `cuisine@varyco.mg` | Cuisinier | `demo1234` |
| Bajio Rakotondrazaka | `bajio@varyco.mg` | Cuisinier | `demo1234` |
| Soa Ratsimba | `soa@varyco.mg` | Cuisinier | `demo1234` |
| Jean Razafindrakoto | `jean@varyco.mg` | Caissier | `Jean2026!` |
| Voahangy Razafimahatratra | `voahangy@varyco.mg` | Caissier | `demo1234` |
| Tiana Andrianjafy | `tiana@varyco.mg` | Caissier | `demo1234` |

### Demandes en attente

| Nom | E-mail de connexion | Poste demandé | Mot de passe |
| --- | --- | --- | --- |
| Kanto Rabemananjara | `kanto@varyco.mg` | Serveur | `demo1234` |
| Mamy Rakotondrabe | `mamy@varyco.mg` | Cuisinier | `demo1234` |
| Sitraka Ravelojaona | `sitraka@varyco.mg` | Caissier | `demo1234` |
| Fenosoa Ranaivo | `fenosoa@varyco.mg` | Serveur | Compte Google |

### Cas particuliers

| Nom | E-mail de connexion | Cas couvert |
| --- | --- | --- |
| Rado Raveloson | `rado@varyco.mg` | Compte actif temporairement bloqué (5 échecs) — mot de passe `demo1234` |
| Lalaina Ravelonarivo | `lalaina@varyco.mg` | Compte Google actif, sans mot de passe local |
| Nirina Andrianina | `nirina@varyco.mg` | Compte serveur désactivé (`inactif`) — mot de passe `demo1234` |
| Jocelyn Rabe | `jocelyn@varyco.mg` | Compte cuisinier désactivé (`inactif`) — mot de passe `demo1234` |

> La connexion se fait avec l'**adresse e-mail**. L'ancien identifiant (`login`) reste accepté en secours.
> `rado@varyco.mg` est bloqué pendant 10 minutes après l'import du seed : attendez la fin du blocage ou réinitialisez son mot de passe depuis **Personnel**.

### Contenu du jeu de données

`database/seed.sql` couvre tout le secteur fonctionnel :

- **12 tables** : 7 occupées et 5 libres ;
- **8 catégories** et **50 articles** : petit-déjeuner, entrées, plats, grillades, accompagnements, boissons, desserts, menus — dont 3 articles en rupture ;
- **42 commandes** réparties sur 45 jours, avec les **7 statuts** représentés le jour même (`envoyee`, `recue`, `en_preparation`, `pret`, `servie`, `payee`, `annulee`) ;
- **29 paiements** : espèces, mobile money et carte, avec remises, paiement regroupant plusieurs commandes et un paiement annulé ;
- des **plats du jour** pour aujourd'hui et les jours précédents ;
- **72 entrées de journal d'audit** : validations de comptes, connexions, annulations, modifications de carte, de tables, encaissements, etc.

## Connexion par e-mail

- La table `users` possède une colonne `email` unique, utilisée comme identifiant de connexion.
- Le formulaire d'inscription demande le nom, l'e-mail, le mot de passe et le poste. L'identifiant interne (`login`) est généré automatiquement à partir de l'e-mail.
- Le formulaire de connexion valide le format de l'e-mail avant l'envoi.
- Les comptes existants ont reçu une adresse `prenom@varyco.mg` via la migration `database/migrations/002_user_email_login.sql`. Modifiez-la si nécessaire avant la mise en production.

> 🔐 Changez le mot de passe de démonstration avant toute utilisation réelle.
> Il peut être modifié via l'endpoint `PATCH /api/auth/password` (authentifié).

## Connexion avec Google

Les écrans **Connexion** et **Inscription** proposent un bouton officiel **Continuer avec Google**. Le jeton d'identité Google est vérifié côté serveur (signature, émetteur et audience) avant toute ouverture de session.

- **Inscription avec Google** : le compte est créé avec l'adresse e-mail et l'avatar Google, le poste choisi sur la page, puis reste `en_attente` jusqu'à la validation par un administrateur.
- **Connexion avec Google** : réservée aux comptes déjà associés à Google et actifs. Un compte en attente est redirigé vers l'écran d'attente.
- Les comptes existants sans adresse e-mail continuent de se connecter avec leur mot de passe. Pour les associer à Google, il faut renseigner `email` / `google_id` (ou recréer le compte avec Google).

### Configuration Google Cloud

1. Dans [Google Cloud Console](https://console.cloud.google.com/), créez (ou sélectionnez) un projet.
2. Configurez l'**écran de consentement OAuth** : type *Externe*, nom de l'application, e-mail d'assistance, scopes `openid`, `email`, `profile`.
3. Dans **API et services → Identifiants**, créez un **ID client OAuth 2.0** de type **Application Web**.
4. Dans **Origines JavaScript autorisées**, ajoutez `http://localhost:5173` (et l'adresse de production le cas échéant). Laissez **URI de redirection autorisés** vide : l'application utilise le flux « Sign in with Google » par jeton d'identité (popup), sans redirection OAuth.
5. Copiez l'identifiant client dans les deux fichiers `.env` :

   ```env
   # server/.env
   GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com

   # client/.env
   VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
   ```

6. Redémarrez l'API et le serveur Vite. Pour une version de production, relancez `npm run build` (la variable `VITE_*` est intégrée au build).

> Le secret client n'est pas utilisé : l'application emploie le flux « Sign in with Google » à base de jeton d'identité.
> Ne placez jamais ce secret dans `client/.env` : toute variable préfixée `VITE_` est intégrée au bundle JavaScript et donc publique. Le client secret reste dans Google Cloud Console (ou, pour un futur flux serveur, dans `server/.env` sans préfixe `VITE_`).

### Migration d'une base existante

`database/schema.sql` intègre désormais les colonnes `email`, `google_id` et `avatar_url`. Pour une base déjà installée, appliquez uniquement la migration (sans perte de données) :

```bash
mysql -u root -p < database/migrations/001_google_auth.sql
mysql -u root -p < database/migrations/002_user_email_login.sql
mysql -u root -p < database/migrations/003_readme_demo_users.sql
```

`003_readme_demo_users.sql` aligne les comptes sur la liste ci-dessous (rôles, statuts et mots de passe), sans toucher aux comptes créés par les tests E2E (`*@varyco.test`). Il est idempotent : il peut être rejoué sans créer de doublons.

## Prisma

Le projet utilise `mysql2` à l'exécution, et **Prisma** pour l'introspection du schéma et la génération du client.

Depuis `server/` :

```bash
npm run prisma:pull       # introspecte la base vers prisma/schema.prisma
npm run prisma:generate   # génère @prisma/client
npm run prisma:push       # vérifie / synchronise le schéma avec MySQL
npm run prisma:validate   # valide le schéma
npm run prisma:studio     # ouvre Prisma Studio
npm run prisma:sync       # enchaîne pull -> generate -> push
```

Les mêmes commandes sont disponibles depuis la racine avec `npm run prisma:<action>`.
Le lanceur se trouve dans `server/scripts/prisma-command.js`.

La connexion est lue depuis `DATABASE_URL` dans `server/.env` via `server/prisma.config.js`.

Prisma 7 nécessite un adaptateur de pilote : le client est exposé dans `server/src/config/prisma.js` et utilise `@prisma/adapter-mariadb` (compatible MySQL / MariaDB).

## Scripts utiles

Depuis la racine :

| Commande | Action |
| --- | --- |
| `npm run install:all` | Installe les dépendances du serveur et du client |
| `npm run dev:server` | Lance l'API en mode développement (nodemon) |
| `npm run dev:client` | Lance l'interface Vite |
| `npm start` | Lance l'API en mode production |

Depuis `server/` :

| Commande | Action |
| --- | --- |
| `npm run dev` | API en mode développement |
| `npm start` | API en mode production |
| `npm test` | Tests Jest |
| `npm run seed:images` | Télécharge les images de démonstration (nécessite Internet) |
| `npm run prisma:pull` | Introspecte la base vers `prisma/schema.prisma` |
| `npm run prisma:generate` | Génère le client Prisma |
| `npm run prisma:push` | Synchronise `prisma/schema.prisma` avec la base |
| `npm run prisma:sync` | Enchaîne `pull` → `generate` → `push` |
| `npm run prisma:studio` | Ouvre Prisma Studio |
| `npm run prisma:validate` | Valide le schéma Prisma |

## Tests E2E (Playwright)

La suite E2E couvre l'interface réelle, l'API Express et la base MySQL (aucune API mockée).

Prérequis :

1. MySQL/MariaDB démarré et base seedée.
2. API sur <http://localhost:5000> (`cd server && npm run dev`).
3. Dépendances et navigateur Playwright installés :

```bash
cd client
npm install
npx playwright install chromium
```

Lancement :

```bash
cd client
npm run test:e2e          # suite complète, séquentielle (workers: 1)
npm run test:e2e:headed   # avec navigateur visible
npm run test:e2e:ui       # mode interactif
npm run test:e2e:report   # rapport HTML du dernier run
```

Le serveur Vite est démarré automatiquement par Playwright (`webServer`). La suite utilise une table dédiée (n° 900), crée ses propres comptes via l'API et nettoie les données à la fin.

Configuration optionnelle par variables d'environnement : `E2E_BASE_URL`, `E2E_API_URL`, `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`.

Les défauts applicatifs encore ouverts sont documentés par des tests marqués `test.fail()` : ils apparaissent en échec attendu et ne cassent pas la CI.

Défauts connus détectés par la suite :

- La cuisine (carte de commande) et la salle (carte « prête ») affichent l'identifiant interne de la table au lieu de son numéro ; le reçu et le bandeau d'addition font de même.
- Le backend ignore la taxe saisie et applique systématiquement 18 % (`server/src/services/paymentService.js`).
- Sur le reçu, un caissier voit `Serveur —` : le nom du serveur nécessite la liste des utilisateurs, réservée à l'administrateur.
- Le toast de disponibilité d'un article décrit l'état précédent (message inversé).

## Rôles et cycle de vie d'une commande

```text
envoyee → recue → en_preparation → pret → servie → payee
```

- **Cuisinier** : `recue`, `en_preparation`, `pret`
- **Serveur** : `servie`
- **Caissier** : `payee`
- **Admin** : peut corriger tous les statuts

Règles principales :

- Le prix de chaque ligne est figé dans `order_items` au moment de la commande.
- Le total est calculé côté serveur : `somme(quantité × prix unitaire) − remise + taxe`.
- Un serveur peut annuler sa commande tant qu'elle est au statut `envoyee` ; ensuite seul l'admin peut l'annuler, avec un motif.
- Un compte créé reste `en_attente` tant que l'admin ne l'a pas validé et ne lui a pas attribué un rôle.
- Les paiements ne sont jamais supprimés : annulation par statut et trace dans `audit_log`.
- Les revenus ne prennent en compte que les paiements au statut `valide`.

## Sécurité

- Ne committez jamais `server/.env` ni `client/.env` : ils sont déjà ignorés par Git.
- Remplacez `JWT_SECRET` et le mot de passe admin de démonstration avant tout déploiement.
- Les mots de passe sont hachés avec bcrypt ; l'API ne renvoie jamais les hashes.
- Les routes sensibles sont protégées par JWT et par rôle côté serveur.

## Dépannage

| Problème | Solution |
| --- | --- |
| `ECONNREFUSED 127.0.0.1:3306` | Démarrez MySQL / MariaDB (XAMPP, WAMP ou service Windows). |
| `Unknown database 'restaurant_db'` | Importez `database/schema.sql` puis `database/seed.sql`. |
| Le port 5000 est déjà utilisé | Modifiez `PORT` dans `server/.env` et le proxy dans `client/vite.config.ts`. |
| Les images des plats ne s'affichent pas | Vérifiez que `server/uploads/items/` est présent et que `UPLOAD_PATH=uploads` est correct. |
| Page blanche ou erreurs CORS | Vérifiez `VITE_API_URL` (client) et `CLIENT_URL` (serveur). |
| « La connexion Google n'est pas configurée sur le serveur » | Renseignez `GOOGLE_CLIENT_ID` dans `server/.env`, puis **redémarrez l'API** : les variables d'environnement ne sont lues qu'au démarrage. |
| `npm install` échoue sur `sharp` | Mettez à jour Node.js (20+) puis relancez l'installation. |

## Documentation

- `docs/utilisateurs-roles-mots-de-passe.md` : comptes existants, droits par rôle et procédures de réinitialisation.
- `docs/migration-plan.md` : correspondance entre l'ancien frontend mocké et les endpoints Express.
- `docs/README.md` : espace de documentation du projet.

## Dépôt

<https://github.com/JeanBajio/GestionRestaurant>
