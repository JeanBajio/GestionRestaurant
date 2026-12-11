USE restaurant_db;

-- Connexion par e-mail : chaque compte existant reçoit une adresse de connexion.
-- Les comptes déjà associés à Google (email non NULL) ne sont pas modifiés.
UPDATE users
SET email = CONCAT(LOWER(login), '@varyco.mg')
WHERE email IS NULL OR email = '';
