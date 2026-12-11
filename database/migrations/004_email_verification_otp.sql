USE restaurant_db;

-- 004_email_verification_otp.sql
-- Ajoute la vérification de l'adresse e-mail par code OTP à l'inscription.
-- L'envoi des codes passe par le SMTP local (Mailpit en développement).
--
-- Idempotent : chaque colonne n'est ajoutée que si elle n'existe pas encore.
-- Les comptes déjà présents sont marqués comme vérifiés pour ne pas bloquer
-- les connexions existantes (dont les comptes de démonstration).

SET @schema = DATABASE();

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE users ADD COLUMN email_verifie TINYINT(1) NOT NULL DEFAULT 0 AFTER bloque_jusqua',
    'SELECT 1'
  )
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @schema AND TABLE_NAME = 'users' AND COLUMN_NAME = 'email_verifie'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE users ADD COLUMN otp_hash VARCHAR(255) NULL AFTER email_verifie',
    'SELECT 1'
  )
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @schema AND TABLE_NAME = 'users' AND COLUMN_NAME = 'otp_hash'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE users ADD COLUMN otp_expire_le DATETIME NULL AFTER otp_hash',
    'SELECT 1'
  )
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @schema AND TABLE_NAME = 'users' AND COLUMN_NAME = 'otp_expire_le'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE users ADD COLUMN otp_envoye_le DATETIME NULL AFTER otp_expire_le',
    'SELECT 1'
  )
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @schema AND TABLE_NAME = 'users' AND COLUMN_NAME = 'otp_envoye_le'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE users ADD COLUMN otp_tentatives TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER otp_envoye_le',
    'SELECT 1'
  )
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @schema AND TABLE_NAME = 'users' AND COLUMN_NAME = 'otp_tentatives'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE users ADD COLUMN otp_envois TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER otp_tentatives',
    'SELECT 1'
  )
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @schema AND TABLE_NAME = 'users' AND COLUMN_NAME = 'otp_envois'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Grandfathering : les comptes existants ne doivent pas être bloqués.
UPDATE users SET email_verifie = 1 WHERE email IS NOT NULL AND email <> '';
