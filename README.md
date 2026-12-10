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
| Frontend | React 19, Vite 7, TypeScript, React Router, Socket.IO Client, Tailwind CSS |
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
JWT_SECRET=change_this_secret
JWT_EXPIRES_IN=12h
CLIENT_URL=http://localhost:5173
UPLOAD_PATH=uploads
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
```

### 4. Tout installer depuis la racine (optionnel)

```bash
npm run install:all
```

## Comptes de démonstration

Après import de `database/seed.sql`, un compte administrateur est créé :

| Rôle | Identifiant | Mot de passe |
| --- | --- | --- |
| Admin | `admin` | `admin1234` |

Les comptes **serveur**, **cuisinier** et **caissier** se créent depuis l'écran d'inscription, puis sont validés par l'administrateur dans **Personnel** (attribution du rôle).

> 🔐 Changez le mot de passe de démonstration avant toute utilisation réelle.
> Il peut être modifié via l'endpoint `PATCH /api/auth/password` (authentifié).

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
| `npm install` échoue sur `sharp` | Mettez à jour Node.js (20+) puis relancez l'installation. |

## Documentation

- `docs/migration-plan.md` : correspondance entre l'ancien frontend mocké et les endpoints Express.
- `docs/README.md` : espace de documentation du projet.

## Dépôt

<https://github.com/JeanBajio/GestionRestaurant>
