# Plan de migration Vary&Co : frontend mocké -> backend réel

## 1) Fonction du frontend -> endpoint Express

### 1.1. Compatibilité `client/lib/api.ts`

| Frontend | Zone / source | Endpoint Express (méthode + URL) | Body attendu | Réponse attendue | Rôles | Observations |
|---|---|---|---|---|---|---|
| `auth.login` | `api.auth.login(login, password)` | `POST /api/auth/login` | `{ login, mot_de_passe }` | `{ token, user: { id, nom, login, role, statut_compte } }` | public | Existe côté backend. Le front envoie `password`, le backend attend `mot_de_passe`. |
| `auth.register` | `api.auth.register(name, login, password)` | `POST /api/auth/register` | `{ nom, login, mot_de_passe }` | `{ message, user: { id, nom, login, statut_compte, role } }` | public | Base existante. Le front mocké utilise `name`, backend `nom`, statut `en_attente`. |
| `tables.list` | `api.tables.list()` | `GET /api/tables` | — | tableau de `restaurant_tables` | `admin` (création), `admin`, `serveur`/`caissier` selon lecture | Route existante. Retourne `id, numero, capacite, etat`. |
| `menu.list` | `api.menu.list()` | `GET /api/menu` | — | structure par catégorie avec `items[]` + `plat_du_jour` | public | La route backend `GET /api/menu` est spécialisée, retourne les catégories et les articles associés; le front attend un tableau `items` global. |
| `categories.list` | `api.categories.list()` | `GET /api/categories` | — | `[{ id, nom, ordre }]` | public | Route existante. Le frontend construit ses catégories avec `name`, donc mapping `nom -> name`. |
| `orders.list` | `api.orders.list()` | `GET /api/orders` | — | liste des commandes | `admin`, `serveur`, `cuisinier`, `caissier` selon rôle | Backend retourne `id, table_id, serveur_id, statut, remarque, motif_annulation, cree_le, ...`. |
| `orders.create` | `api.orders.create({ tableId, waiterId, status, lines })` | `POST /api/orders` | `{ table_id, serveur_id, statut, remarque, items: [{ item_id, quantite, remarque, prix_unitaire? }] }` | commande créée `{ id, table_id, serveur_id, statut }` | `serveur`, `admin` | Front mocké envoie `lines` avec `unitPrice`; backend attend `order_items` via `items[]`. |
| `orders.update` | `api.orders.update(orderId, status)` | `PATCH /api/orders/:id/status` | `{ status }` | commande mise à jour | `serveur`, `cuisinier`, `caissier`, `admin` | Transition limitée par `orderService.allowedTransitions`. |
| `orders.cancel` | `api.orders.cancel(orderId)` | `PATCH /api/orders/:id/cancel` | `{ motif }` | commande annulée | `serveur` si `envoyee`, `admin` | Le front a besoin d’un motif obligatoire. |
| `bills.forTable` | `api.bills.forTable(tableId)` | `GET /api/bills/tables/:id/bill` | — | `{ table_id, numero_table, items[], total }` | `caissier`, `admin`, `serveur` | Backend calcule la facture pour les commandes `servie` non payées. |
| `history.orders` | `api.history.orders()` | `GET /api/history/orders` | `?date=&table=&statut=` | historique commandes | `admin`, `caissier` | Les filtres date/table/statut existent côté backend. |
| `history.payments` | `api.history.payments()` | `GET /api/history/payments` | `?date=&table=&statut=` | historique paiements | `admin`, `caissier` | Route existante ; le frontend n’exploite pas encore les filtres. |
| `revenue.list` | `api.revenue.list()` | `GET /api/revenue/daily?from=&to=` | — | `[{ day, total }]` | `admin`, `caissier` | Données agrégées par jour. |
| `revenue.today` | `api.revenue.today()` | `GET /api/revenue/today` | — | `[{ mode, total }]` | `admin`, `caissier` | Equivalent du “mode de paiement” du front. |
| `stats.summary` | `api.stats.summary()` | `GET /api/stats` | — | `{ total_orders, avg_transmission_minutes, avg_preparation_minutes }` | `admin` | Le front ne l’utilise pas encore; c’est bien la base pour le tableau de bord. |
| `users.list` | `api.users.list()` | `GET /api/users` | — | liste des utilisateurs | `admin` | Front attend `name`, `login`, `role`, `status`. |
| `users.update` | `api.users.update(id, data)` | `PATCH /api/users/:id` | données utilisateur partiellement modifiables | utilisateur mis à jour | `admin` | Le backend accepte des champs SQL cohérents. |
| `specials.list` | `api.specials.list()` | `GET /api/specials?date=YYYY-MM-DD` | — | liste des plats du jour | public | Backend renvoie `plats_du_jour` et le front attend un tableau d’articles. |
| `audit.list` | `api.audit.list()` | `GET /api/audit` (à créer) | `?limit=300` | `[{ id, date, user, action, detail }]` | `admin` | Il n’existe pas aujourd’hui; `auditController.js` est un placeholder. |

### 1.2. Mapping des manipulations directes des tableaux exportés dans `components/restaurant-app.tsx`

| Frontend | Zone dans `restaurant-app.tsx` | Endpoint Express cible | Détails de mapping |
|---|---|---|---|
| `items` (lecture) | `OrderLines`, `menu-grid`, `admin/carte` | `GET /api/menu` puis `GET /api/categories` | Front filtre `items` par `categoryId`, `available`, `special`, `image`. Backend retourne `categories[].items` avec `plat_du_jour`. |
| `items.push(...)` | route `/admin/carte`, bouton “Nouvel article” | `POST /api/menu/items` | Le front construit `{ name, price, categoryId, description, available, image }`; backend attend `{ nom, prix, categorie_id, description, disponible, image }`. |
| `items[i].available = !items[i].available` | route `/admin/carte` | `PATCH /api/menu/items/:id/availability` | Body `{ disponible: 0/1 }`; le front doit envoyer le booléen converti en 0/1. |
| `i.special = !i.special` | route `/admin/carte` | `PUT /api/specials` ou `POST /api/specials` (à harmoniser) | Le backend propose `PUT /api/specials` avec `{ date, items: [{ article_id }] }`; le front doit envoyer le `id` de l’article. |
| `categories.push(...)` | `/admin/carte`, “Nouvelle catégorie” | `POST /api/categories` | Backend exige `{ nom }` ; le front construit `{ name }`. |
| `tables.push(...)` | `/admin/tables`, “Ajouter une table” | `POST /api/tables` | Backend attend `{ numero, capacite, etat }` ; front travaille avec `{ number, seats }`. |
| `tables[i].seats = n` | `/admin/tables`, “Modifier” | `PATCH /api/tables/:id` | Body `{ capacite: n }`; le front doit le mapper de `seats -> capacite`. |
| `tables.splice(...)` | `/admin/tables`, “Supprimer” | `DELETE /api/tables/:id` | Requis côté admin. |
| `users.push(...)` / demande de compte | `/connexion` bouton “Demander un accès” | `POST /api/auth/register` | Le front “demo” ne fait rien côté back; ce point est réel, non simulé. |
| `users[i].role = val; users[i].status = 'actif'` | `/admin/personnel`, “Valider” | `PATCH /api/users/:id/validate` | Body `{ role }`, statut `actif`. |
| `users[i].status = ...` | `/admin/personnel` | `PATCH /api/users/:id/deactivate` | Activation/désactivation du compte. |
| `users.splice(...)` | `/admin/personnel`, “Supprimer” | `DELETE /api/users/:id` | Route existante. |
| `orders` création | route `/salle`, `doSend()` | `POST /api/orders` | Front envoie des lignes en `unitPrice` et `itemId`, backend les transforme en `order_items` et conserve `prix_unitaire`. |
| `orders.update` / `pushStatus` | routes `/salle`, `/cuisine`, caisse | `PATCH /api/orders/:id/status` | Le front mappe les statuts selon le workflow métier. |
| `orders.cancel` | historique admin | `PATCH /api/orders/:id/cancel` | Requiert `{ motif }`. |
| `payments.unshift(...)` | route `/caisse`, encaissement | `POST /api/bills/payments` | Endpoint existant : `POST /api/bills/payments` ; le front doit envoyer `{ table_id, mode, remise, taxe }` ou valeurs calculées. |
| `payments[...] .status = 'annule'` | `/historique`, annulation d’un paiement | `PATCH /api/bills/payments/:id/cancel` | Le back attend `{ motif }`. |
| `audit.unshift(...)` | journal d’audit (front-dev) | `POST /api/audit` (à créer) | La base est prête dans `audit_log`, mais il manque un endpoint public/administrateur pour lire et écrire. |

### 1.3. Mappage des zones du composant les plus sensibles

- `restaurant-app/client/components/restaurant-app.tsx:36-44` : état de commande + création de commande.
- `restaurant-app/client/components/restaurant-app.tsx:53-58` : vue dashboard, salle, cuisine, caisse, historique, recettes.
- `restaurant-app/client/components/restaurant-app.tsx:59-61` : administrations carte, tables, personnel.
- `restaurant-app/client/components/restaurant-app.tsx:62` : journal d’audit.
- `restaurant-app/client/components/restaurant-app.tsx:63` : rendu du reçu PDF/HTML à partir d’un paiement en mémoire.

---

## 2) Table d’adaptation front ↔ back

| Front | Back / SQL | Remarque |
|---|---|---|
| `name` | `nom` | sur `users`, `categories`, `items` |
| `login` | `login` | identifiant unique, utilisé comme login de connexion |
| `password` | `mot_de_passe` dans le payload, `mot_de_passe_hash` en base | mot de passe hashé par `bcrypt` |
| `role` | `role` | enum `admin|serveur|cuisinier|caissier` |
| `status` | `statut_compte` | enum `en_attente|actif|inactif` |
| `price` | `prix` | DECIMAL(10,2), en MGA, sans décimales côté UI |
| `categoryId` | `categorie_id` | FK dans `items` |
| `available` | `disponible` | tinyint 0/1 |
| `description` | `description` | texte libre |
| `image` | `items.image` / fichier en `/server/uploads/items/` | le champ contient le nom du fichier, pas l’URL complète |
| `special` | `plats_du_jour` | pas de colonne dans `items`; dérivé par relation `article_id + date_jour` |
| `tableId` | `table_id` | FK vers `restaurant_tables` |
| `number` | `numero` | table number |
| `seats` | `capacite` | capacité de table |
| `waiterId` | `serveur_id` | serveur assigné à la commande |
| `status` (commande) | `statut` | enum `envoyee|recue|en_preparation|pret|servie|payee|annulee` |
| `lines` | `order_items` | le panier de front devient plusieurs lignes dans `order_items` |
| `itemId` | `item_id` | FK vers `items` |
| `quantity` | `quantite` | quantité commandée |
| `note` | `remarque` | note cuisine au niveau de la ligne |
| `unitPrice` | `prix_unitaire` | prix copié à l’instant de la commande |
| `receipt` | `numero_recu` | reçu unique, séquentiel côté backend |
| `amount` | `montant_total` | montant du paiement final |
| `method` | `mode` | enum `especes|mobile_money|carte` |
| `discount` | `remise` | montant ou pourcentage selon l’implémentation choisie ; front envoie pourcentage, back stocke montant (
| `tax` | `taxe` | valeur en MGA, calculée ou fixée selon règle métier |
| `date` | `paye_le` / `cree_le` / `date_jour` | timestamp réel en base |
| `user` contenu du journal audit | `audit_log.user_id + detail` | le front a un objet simple, le back stocke JSON dans `detail` |

### Champs du front sans colonne directe en base

- `Order.lines[].unitPrice` : copié en `order_items.prix_unitaire`, donc pas de colonne `unitPrice` dans SQL.
- `Item.special` : pas de champ direct dans `items`; dérivé par `plats_du_jour`.
- `User.name` : en base `nom`.
- `Table.seats` : en base `capacite`.
- `Payment.method` : UI “Espèces / Mobile money / Carte”, base `mode` avec valeurs en anglais `especes|mobile_money|carte`.
- `Payment.receipt` : UI affiche `REC-2026-...`; base stocke `numero_recu` comme `RC000001`.
- `audit.user` / `audit.action` / `audit.detail` : le journal front est une simplification côté client ; dans la base ces infos sont dans `audit_log` et `detail` JSON.
- `lightweight object `api` exports` : ne correspondent pas à des tables; ils sont des façades de client.

---

## 3) Écarts de logique à trancher, avec proposition sans changer l’interface

### 3.1. Remise en % côté UI contre montant côté `paymentService.js`

- Front actuel : `discount` est un pourcentage (`0`, `5`, `10`) dans `components/restaurant-app.tsx`.
- Backend actuel : `paymentService.create` attend `remise` comme nombre brut, puis applique `const remiseMax = Math.min(remise, montantSousTotal);` et le stocke comme montant, pas pourcentage.
- Problème : le front affiche le pourcentage, le back stocke un montant ; on a donc un type différent pour la même donnée.
- Proposition sans changer l’interface : conserver le front tel quel (`discount %`), mais dans le payload API envoyer `{ remise_pourcentage: discount }`, et côté serveur calculer `remise_montant = montant_sous_total * remise_pourcentage / 100` avant insertion. Le champ `payments.remise` peut rester un montant en MGA, en gardant l’UI identique.

### 3.2. Taxe saisie en Ar côté UI contre 18 % fixe côté serveur

- Front actuel : `tax` est saisie manuellement (champ `Taxe (Ar)`) et additionnée au total.
- Backend actuel : `paymentService.js` calcule `taxes = montantSousTotal * 0.18` en dur.
- Problème : la logique n’est pas la même entre front et back.
- Proposition sans changer l’interface : garder le champ `Taxe (Ar)` dans le front pour l’affichage et pour la saisie utilisateur, mais côté backend ignorer la valeur brute du payload et recalculer `taxe` selon la règle 18 % fixe ; ou, si le besoin métier demande un double contrôle administratif, envoyer `taxe_saisie` en plus, mais ne l’utiliser que comme `taxe` visible et calculer la différence côté back en `audit_log`. Pour un minimum de cohérence, la règle simple retenue est : `taxe = 18% du sous-total` et l’UI continue d’afficher le montant calculé.

### 3.3. Reçu PDF en “FCFA” avec décimales

- Front actuel : `formatAr` affiche `12 000 Ar` et les PDFs du backend affichent `FCFA` avec décimales (`toFixed(2)`).
- Règle demandée : “Tous les montants sont en Ariary (MGA), sans décimales, via le `formatAr` existant (`12 000 Ar`). Aucun `FCFA`, aucun `$` ni `€`, y compris dans les PDF ou CSV du backend.”
- Proposition : adapter `paymentService.getReceipt()` et `revenueService.export()` pour formatter toute sortie en MGA sans décimales, par exemple `12 000 Ar`. Pour PDF, utiliser `Intl.NumberFormat('fr-FR')` ou `Math.round` au niveau de l’écriture du document, puis poser exactement `Ar` comme unité. Le fichier CSV doit exporter uniquement des montants entiers en Ar, sans `FCFA`.

### 3.4. Numéro de reçu généré côté client dans le front contre séquentiel serveur

- Front actuel : `receipt: REC-2026-${String(payments.length + 42)...}`.
- Backend actuel : `getNextReceiptNumber()` génère `RC000001`, `RC000002`, etc.
- Problème : le front génère un format différent du backend ; la base exige un unique séquentiel, pas un pseudo-numéro UI.
- Proposition : garder la vue de front tel quel dans l’UI (`REC-2026-...`), mais côté backend créer le vrai `numero_recu` unique, avec un format standard `RC000001` ou `REC-2026-0001` selon la convention validée. Puis renvoyer ce numéro au front pour affichage dans le reçu. Le point clé n’est pas le format string, mais l’unicité et la séquentialité côté server.

---

## 4) Fonctionnalités du front sans équivalent backend

### 4.1. Journal d’audit

- Front : `/admin/journal` affiche les dernières actions.
- Backend : `auditController.js` est un placeholder, aucune route n’existe; `auditService.log()` existe et écrit dans `audit_log`.
- Endpoint à ajouter :
  - `GET /api/audit?limit=300` → liste les dernières entrées du journal.
  - `POST /api/audit` → enregistre une action audit if needed, ou laisse `auditService.log()` comme point d’entrée interne unique.
- Rôles : `admin`.

### 4.2. Changement de mot de passe

- Front : `/reinitialiser` propose “Ancien mot de passe” + “Nouveau mot de passe”.
- Backend : il n’existe ni route ni service dédié.
- Endpoint à ajouter :
  - `PATCH /api/users/me/password` ou `PATCH /api/users/:id/password`.
  - Body : `{ ancien_mot_de_passe, nouveau_mot_de_passe }`.
  - Rôle : `admin`, `serveur`, `cuisinier`, `caissier`, selon l’utilisateur connecté.

### 4.3. Filtres de l’historique

- Front : date de début, date de fin, table, statut.
- Backend : `historyService` supporte déjà `date`, `table`, `statut` pour `orders` et `payments`.
- Endpoint existant : `GET /api/history/orders` et `GET /api/history/payments` avec query params.
- À valider : accepter les filtres `from`, `to`, `table`, `statut` pour refléter la UI (front apporte `date` unique, mais la logique le plus cohérent est `date_from`, `date_to`).

### 4.4. Recettes par période et par mode de paiement

- Front : `route === "/recettes"` affiche “Cette semaine / Ce mois / Cette année”, plus détail par mode de paiement.
- Backend : `revenueService.daily`, `monthly`, `today` existent, mais pas de route “par mode” pour agrégation détaillée par méthode de paiement sur une période.
- Endpoint à ajouter :
  - `GET /api/revenue/period?from=YYYY-MM-DD&to=YYYY-MM-DD&mode=especes|mobile_money|carte`
  - `GET /api/revenue/modes?from=&to=` ou `GET /api/revenue/by-method`
  - Rôles : `admin`, `caissier`.

### 4.5. Tableau de bord (statistiques du jour)

- Front : “Commandes aujourd’hui”, “Recette du jour”, “Tables occupées”, “En attente”.
- Backend : `statsService.getStats()` est global, pas “du jour” ni “par rôle”.
- Endpoint à ajouter :
  - `GET /api/stats/dashboard?date=YYYY-MM-DD`
  - Body/Params : `date`, optionnel `role` si besoin.
  - Réponse attendue : `{ commandes_aujourd_hui, recette_aujourd_hui, tables_occupees, demandes_en_attente }`.
  - Rôles : `admin`.

### 4.6. Plan de salle (nombre de places)

- Front : “8 tables”, “Table X”, “{t.seats} places”, “Table 1 / 2 t” etc.
- Backend : `restaurant_tables` a `numero` et `capacite`, donc la donnée existe.
- Endpoint à ajouter ou corriger :
  - `GET /api/tables` reçoit déjà `capacite`; le front doit l’afficher comme “places”.
  - Pas d’endpoint nouveau strictement nécessaire; uniquement un mapping correct. En revanche, l’UI doit mapper `capacite => seats` et le calcul “occupée” doit reposer sur `orders` en cours. 

### 4.7. Plats du jour

- Front : `i.special` et `Plat du jour` sur la carte.
- Backend : `specials` existe (`GET /api/specials`, `PUT /api/specials`, `DELETE /api/specials/:id`).
- Endpoint existant : `GET /api/specials?date=YYYY-MM-DD`.
- Point de cohérence : `GET /api/menu` renvoie déjà `plat_du_jour` sur chaque article; le front doit réadapter son usage et ne pas attendre un tableau séparé. 

### 4.8. Création de compte (“Demander un accès”)

- Front : bouton `Demander un accès` dans le login screen, actuellement seulement une toast.
- Backend : `POST /api/auth/register` existe, mais le front ne se branche pas dessus ; la route retourne un compte en attente.
- Endpoint à utiliser : `POST /api/auth/register`.
- Body : `{ nom, login, mot_de_passe }`.
- Rôle : public.

### 4.9. Événements Socket.IO déjà émis et ceux qui manquent

#### Déjà émis

- `menu:updated` : `emitMenuUpdated()`
- `item:soldout` : `emitItemSoldOut()`
- `order:new` : `emitOrderNew()`
- `order:received` : `emitOrderReceived()`
- `order:ready` : `emitOrderReady()`
- `order:served` : `emitOrderServed()`
- `pong` : `ping` / `pong` test

#### Manquants pour le frontend v0

- `order:cancelled`
- `payment:created`
- `payment:cancelled`
- `user:created` ou `user:validated`
- `user:password-reset`
- `table:updated`
- `audit:added`
- `cash:updated` (ou équivalent pour la caisse)
- `dashboard:refresh` (aggrégation des KPIs)

Endpoint / transport / logique d’émission recommandés:

- `server/src/sockets.js` : ajouter chaque événement sur les bonnes rooms (`admin`, `cuisine`, `caisse`, `serveur:${id}`), en gardant la logique de `ioInstance.to(...)`.

---

## 5) Fichiers à modifier / créer / supprimer, par ordre de migration

### Étape 1 — fondation du client

1. `restaurant-app/client/lib/api.ts`
   - remplacer les données mockées par des appels API réels.
   - adapter les types TypeScript (`name` ↔ `nom`, `tableId` ↔ `table_id`, etc.).

2. `restaurant-app/client/components/restaurant-app.tsx`
   - supprimer les mutations directes sur `items`, `orders`, `payments`, `users`, `tables`, `categories`, `audit`.
   - remplacer par `fetch` / `axios` (ou `fetch` natif) + `useEffect` / `useMemo` + `toast`.
   - ne pas toucher à la structure JSX ni aux classes CSS.

### Étape 2 — API backend manquante / complémentaire

3. `restaurant-app/server/src/routes/audit.js`
   - créer la route `GET /api/audit`.
   - ajouter `router.get('/', auth, roles('admin'), auditController.list);`.

4. `restaurant-app/server/src/controllers/auditController.js`
   - compléter le placeholder.

5. `restaurant-app/server/src/services/auditService.js`
   - compléter `list(limit)` si besoin.

6. `restaurant-app/server/src/routes/auth.js`
   - compléter les endpoints de password reset / account request si requis.

7. `restaurant-app/server/src/controllers/authController.js`
   - ajouter le contrôleur de reset password si besoin.

8. `restaurant-app/server/src/services/authService.js`
   - ajouter la logique de changement de mot de passe.

### Étape 3 — alignement des données et logique métier

9. `restaurant-app/server/src/services/paymentService.js`
   - uniformiser le calcul de remise / taxe.
   - passer en MGA sans décimales pour les PDF/CSV.
   - séquencer `numero_recu` côté serveur.

10. `restaurant-app/server/src/services/revenueService.js`
    - adapter les exports CSV/PDF en MGA sans `FCFA`.
    - intégrer le mode de paiement et la période.

11. `restaurant-app/server/src/services/orderService.js`
    - adapter les statuts et transitions selon le workflow front.
    - vérifier l’autorisation des rôles et la validation des commandes.

12. `restaurant-app/server/src/services/itemService.js`
    - vérifier la cohérence entre `special` et `plats_du_jour`.
    - implémenter les mises à jour `available` / `image` / `menu`.

13. `restaurant-app/server/src/services/userService.js`
    - finaliser la validation des comptes et le reset password.

### Étape 4 — sockets et flux temps réel

14. `restaurant-app/server/src/sockets.js`
    - ajouter les événements manquants : `order:cancelled`, `payment:created`, `user:validated`, `table:updated`, etc.

15. `restaurant-app/server/src/sockets/index.js`
    - vérifier les `join`/`rooms` selon les rôles et les notifications.

### Étape 5 — schéma et données

16. `restaurant-app/database/schema.sql`
    - éventuellement ajuster les détails de type et de format des identifiants (numéro reçu, état des paiements, etc.) selon la convention finale retenue.

17. `restaurant-app/server/tests/*`
    - adapter les tests existants sans casser l’existant.

### Fichiers à supprimer ou neutraliser

- `restaurant-app/server/src/controllers/auditController.js` : placeholder à compléter, pas à supprimer.
- `restaurant-app/server/src/models/*` : pas de suppression nécessaire ; ils sont des stubs, mais pas prioritaires pour l’étape 1.
- `restaurant-app/client/lib/api.ts` : pas à supprimer, mais entièrement remplacé.

---

## Conclusion de migration

Le frontend v0 est visuellement prêt et structurellement cohérent, mais il dépend de données mockées, d’actions locales, de messages `toast` et de calculs de rendu sans source backend. La vraie migration consiste à stabiliser les endpoints existants, compléter les routes manquantes (`audit`, password reset, socket events), harmoniser les conventions de nommage (`name`/`nom`, `tableId`/`table_id`, `items`/`order_items`), puis brancher le composant sur des appels API réels sans changer la mise en page ni le rendu visuel.
