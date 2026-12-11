DROP DATABASE IF EXISTS restaurant_db;
CREATE DATABASE restaurant_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE restaurant_db;

CREATE TABLE users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(150) NOT NULL,
  login VARCHAR(100) NOT NULL,
  email VARCHAR(190) NULL,
  google_id VARCHAR(255) NULL,
  avatar_url VARCHAR(500) NULL,
  -- NULL pour les comptes créés uniquement avec Google (aucun mot de passe local).
  mot_de_passe_hash VARCHAR(255) NULL,
  role ENUM('admin', 'serveur', 'cuisinier', 'caissier') NULL,
  role_demande ENUM('serveur', 'cuisinier', 'caissier') NULL,
  statut_compte ENUM('en_attente', 'actif', 'inactif') NOT NULL DEFAULT 'en_attente',
  tentatives_echec TINYINT UNSIGNED NOT NULL DEFAULT 0,
  bloque_jusqua DATETIME NULL,
  -- Vérification de l'adresse e-mail par code OTP (Mailpit en développement).
  email_verifie TINYINT(1) NOT NULL DEFAULT 0,
  otp_hash VARCHAR(255) NULL,
  otp_expire_le DATETIME NULL,
  otp_envoye_le DATETIME NULL,
  otp_tentatives TINYINT UNSIGNED NOT NULL DEFAULT 0,
  otp_envois TINYINT UNSIGNED NOT NULL DEFAULT 0,
  cree_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_login (login),
  UNIQUE KEY uk_users_email (email),
  UNIQUE KEY uk_users_google_id (google_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE categories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  ordre INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_nom (nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  categorie_id BIGINT UNSIGNED NOT NULL,
  nom VARCHAR(150) NOT NULL,
  prix DECIMAL(10,2) NOT NULL,
  disponible TINYINT(1) NOT NULL DEFAULT 1,
  image VARCHAR(255) NULL,
  description TEXT NULL,
  PRIMARY KEY (id),
  KEY idx_items_categorie_id (categorie_id),
  CONSTRAINT fk_items_categorie
    FOREIGN KEY (categorie_id) REFERENCES categories(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE restaurant_tables (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero INT NOT NULL,
  capacite TINYINT UNSIGNED NOT NULL,
  etat ENUM('libre', 'occupee') NOT NULL DEFAULT 'libre',
  PRIMARY KEY (id),
  UNIQUE KEY uk_restaurant_tables_numero (numero)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE plats_du_jour (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  article_id BIGINT UNSIGNED NOT NULL,
  date_jour DATE NOT NULL,
  ordre TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_plats_du_jour_article_date (article_id, date_jour),
  KEY idx_plats_du_jour_date (date_jour),
  CONSTRAINT fk_plats_du_jour_article
    FOREIGN KEY (article_id) REFERENCES items(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  table_id BIGINT UNSIGNED NOT NULL,
  serveur_id BIGINT UNSIGNED NULL,
  statut ENUM('envoyee', 'recue', 'en_preparation', 'pret', 'servie', 'payee', 'annulee') NOT NULL DEFAULT 'envoyee',
  remarque TEXT NULL,
  motif_annulation VARCHAR(255) NULL,
  cree_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  recu_le DATETIME NULL,
  pret_le DATETIME NULL,
  servi_le DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_orders_statut_table_date (statut, table_id, cree_le),
  KEY idx_orders_table_id (table_id),
  KEY idx_orders_serveur_id (serveur_id),
  CONSTRAINT fk_orders_table
    FOREIGN KEY (table_id) REFERENCES restaurant_tables(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_orders_serveur
    FOREIGN KEY (serveur_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  quantite INT UNSIGNED NOT NULL DEFAULT 1,
  prix_unitaire DECIMAL(10,2) NOT NULL,
  remarque VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_order_items_order_id (order_id),
  KEY idx_order_items_item_id (item_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_order_items_item
    FOREIGN KEY (item_id) REFERENCES items(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  table_id BIGINT UNSIGNED NOT NULL,
  caissier_id BIGINT UNSIGNED NULL,
  montant_sous_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  remise DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  taxe DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  montant_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  mode ENUM('especes', 'mobile_money', 'carte') NOT NULL,
  statut ENUM('valide', 'annule') NOT NULL DEFAULT 'valide',
  numero_recu VARCHAR(50) NOT NULL,
  paye_le DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_payments_numero_recu (numero_recu),
  KEY idx_payments_paye_le (paye_le),
  KEY idx_payments_table_id (table_id),
  KEY idx_payments_caissier_id (caissier_id),
  CONSTRAINT fk_payments_table
    FOREIGN KEY (table_id) REFERENCES restaurant_tables(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_payments_caissier
    FOREIGN KEY (caissier_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payment_orders (
  payment_id BIGINT UNSIGNED NOT NULL,
  order_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (payment_id, order_id),
  KEY idx_payment_orders_order_id (order_id),
  CONSTRAINT fk_payment_orders_payment
    FOREIGN KEY (payment_id) REFERENCES payments(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_payment_orders_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  cible VARCHAR(150) NOT NULL,
  detail JSON NULL,
  cree_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_log_user_id (user_id),
  KEY idx_audit_log_cree_le (cree_le),
  CONSTRAINT fk_audit_log_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
