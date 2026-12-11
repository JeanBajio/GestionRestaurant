# Utilisateurs, rôles et mots de passe

> ⚠️ **Document interne sensible.** Il contient des mots de passe provisoires.
> Ne pas le publier ni le versionner sur un dépôt public. Changez les mots de passe
> de démonstration avant toute utilisation réelle.

Dernière mise à jour : 11 décembre 2026

## 1. Connexion

- URL : `/connexion`
- Identifiant : **adresse e-mail** (colonne `email` de la table `users`).
- Les anciens identifiants (`login`) restent acceptés en secours.
- Un compte doit être au statut **`actif`** pour se connecter.
- Un compte **`en_attente`** est redirigé vers l'écran d'attente jusqu'à validation par un administrateur.
- Un compte **`inactif`** est refusé.
- La connexion Google reste disponible via **Continuer avec Google** (compte Google préalablement associé ou créé).

## 2. Comptes du seed de démonstration

Le seed crée **24 comptes** qui couvrent tous les rôles et tous les statuts
(actif, en attente, inactif, bloqué temporairement, compte Google). La liste complète
et les mots de passe de démonstration se trouvent dans le `README.md`, section
**Comptes de démonstration**.

Comptes principaux pour tester chaque espace :

| Nom | E-mail de connexion | Identifiant | Rôle | Statut | Mot de passe |
| --- | --- | --- | --- | --- | --- |
| Andry Randria | `admin@varyco.mg` | `admin` | Administrateur | actif | `admin1234` (provisoire) |
| Rabe lafaratra | `rabe@varyco.mg` | `Rabe` | Serveur | actif | `Rabe2026!` (provisoire) |
| Hery Rabe | `cuisine@varyco.mg` | `cuisine` | Cuisinier | actif | `demo1234` (provisoire) |
| Jean Razafindrakoto | `jean@varyco.mg` | `Jean` | Caissier | actif | `Jean2026!` (provisoire) |

### Mots de passe de démonstration

Les mots de passe sont stockés **hachés avec bcrypt** (`$2b$10$…`) et ne peuvent pas
être relus depuis la base. Ceux du seed sont connus :

- `admin1234` : administrateur principal ;
- `Rabe2026!` / `Jean2026!` : serveur et caissier de démonstration ;
- `demo1234` : tous les autres comptes du seed (sauf comptes Google, sans mot de passe local).

En cas d'oubli sur un compte réel, un administrateur doit le réinitialiser depuis
**Personnel** (voir section 6).

## 3. Rôles et accès

| Rôle | Écrans accessibles | Actions principales |
| --- | --- | --- |
| **Administrateur** (`admin`) | Tableau de bord, Historique, Recettes, Carte & plats du jour, Tables, Personnel, Journal d'audit | Gérer le menu, les catégories, les tables, les comptes, les rôles et les mots de passe. Corriger tous les statuts de commande. Annuler un paiement. |
| **Serveur** (`serveur`) | Salle | Choisir une table, composer une commande, l'envoyer en cuisine, marquer une commande **Servie**. |
| **Cuisinier** (`cuisinier`) | Cuisine | Accuser réception (`recue`), passer en préparation, marquer **Prête**, signaler un article épuisé. |
| **Caissier** (`caissier`) | Caisse, Historique, Recettes | Encaisser une table, appliquer une remise, éditer un reçu, consulter les recettes. |

### Cycle d'une commande

```text
envoyee → recue → en_preparation → pret → servie → payee
```

| Transition | Rôles autorisés |
| --- | --- |
| `envoyee → recue` | cuisinier, admin |
| `recue → en_preparation` | cuisinier, admin |
| `en_preparation → pret` | cuisinier, admin |
| `pret → servie` | serveur, admin, caissier |
| `servie → payee` | caissier, admin |

## 4. Statuts de compte

| Statut | Signification |
| --- | --- |
| `en_attente` | Compte créé mais pas encore validé par un administrateur. Connexion refusée. |
| `actif` | Compte autorisé à se connecter. |
| `inactif` | Compte désactivé. Connexion refusée. |

## 5. Créer un compte

1. L'utilisateur ouvre `/inscription`.
2. Il renseigne son **nom**, son **adresse e-mail**, un **mot de passe** (8 caractères minimum) et son **poste**.
3. Le compte est créé au statut `en_attente`.
4. Un administrateur ouvre **Personnel**, choisit le rôle puis clique sur **Valider**.
5. L'utilisateur peut alors se connecter avec son e-mail.

Une inscription via Google suit le même principe : le compte reste `en_attente` jusqu'à validation.

## 6. Réinitialiser un mot de passe

### Depuis l'interface

1. Se connecter avec un compte **administrateur**.
2. Ouvrir **Personnel**.
3. Cliquer sur **Réinit. mot de passe** sur la ligne de l'utilisateur.
4. Saisir un mot de passe provisoire (8 caractères minimum) et confirmer.
5. Communiquer le mot de passe à l'utilisateur, qui pourra le changer après connexion.

### Via l'API

```http
PATCH /api/users/:id/password
Authorization: Bearer <token_admin>
Content-Type: application/json

{ "nouveau_mot_de_passe": "NouveauMotDePasse2026!" }
```

### Changer son propre mot de passe

```http
PATCH /api/auth/password
Authorization: Bearer <token>
Content-Type: application/json

{ "ancien_mot_de_passe": "AncienMotDePasse", "nouveau_mot_de_passe": "NouveauMotDePasse" }
```

## 7. Règles de sécurité

- Mot de passe : **8 caractères minimum**.
- Après **5 échecs**, le compte est bloqué pendant **15 minutes**.
- Les mots de passe ne sont **jamais stockés en clair**.
- Utilisez un mot de passe différent pour chaque compte.
- Changez immédiatement les mots de passe provisoires (`admin1234`, `Jean2026!`, `Rabe2026!`).
- Désactivez (`inactif`) les comptes du personnel qui quitte l'établissement.
- Ne partagez pas ce document par e-mail ni sur un dépôt public.

## 8. Consultation des comptes

Pour lister les comptes sans exposer les mots de passe :

```sql
SELECT id, nom, login, email, role, statut_compte
FROM users
ORDER BY id;
```

Pour retrouver les comptes sans adresse e-mail :

```sql
SELECT id, nom, login
FROM users
WHERE email IS NULL OR email = '';
```
