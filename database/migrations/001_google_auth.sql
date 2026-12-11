USE restaurant_db;

-- Connexion Google : adresse e-mail, identifiant Google et avatar.
-- Le mot de passe local devient facultatif (NULL = compte Google sans mot de passe).
ALTER TABLE users
  MODIFY COLUMN mot_de_passe_hash VARCHAR(255) NULL,
  ADD COLUMN email VARCHAR(190) NULL AFTER login,
  ADD COLUMN google_id VARCHAR(255) NULL AFTER email,
  ADD COLUMN avatar_url VARCHAR(500) NULL AFTER google_id,
  ADD UNIQUE KEY uk_users_email (email),
  ADD UNIQUE KEY uk_users_google_id (google_id);
