USE restaurant_db;

-- 003_readme_demo_users.sql
-- Aligne les comptes de démonstration sur ceux documentés dans README.md.
-- Idempotent : chaque compte est reconnu par son adresse e-mail.
--
-- À exécuter sur une base existante qui n'a pas encore importé le seed
-- complet (ou dont les comptes ont été modifiés). Les comptes créés par
-- les tests E2E (*@varyco.test) ne sont pas touchés.

INSERT INTO users
  (nom, login, email, google_id, avatar_url, mot_de_passe_hash, role, role_demande, statut_compte, tentatives_echec, bloque_jusqua, cree_le)
VALUES
  ('Andry Randria', 'admin', 'admin@varyco.mg', NULL, NULL,
   '$2b$10$J7BBx3xMruYwMzuFnfTJOuHnjB1VBpL0Dk0uE9fkAEuyDNJBjcr7m',
   'admin', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 420 DAY, '08:00:00')),
  ('Miora Rakoto', 'serveur', 'serveur@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 400 DAY, '08:10:00')),
  ('Hery Rabe', 'cuisine', 'cuisine@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'cuisinier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 390 DAY, '08:20:00')),
  ('Fanja Randrianasolo', 'fanja', 'fanja@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'admin', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 380 DAY, '09:00:00')),
  ('Tahiry Andriamihaja', 'tahiry', 'tahiry@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 370 DAY, '09:10:00')),
  ('Norlande Rakoto', 'norlande', 'norlande@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 360 DAY, '09:20:00')),
  ('Rabe lafaratra', 'Rabe', 'rabe@varyco.mg', NULL, NULL,
   '$2b$10$JusQMmgi5qA32hw/n/QUJuKL7zohRX1AWdFQpoft9dENpv.CIfUTO',
   'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 350 DAY, '09:30:00')),
  ('Bajio Rakotondrazaka', 'Bajio', 'bajio@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'cuisinier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 340 DAY, '09:40:00')),
  ('Soa Ratsimba', 'soa', 'soa@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'cuisinier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 330 DAY, '09:50:00')),
  ('Jean Razafindrakoto', 'Jean', 'jean@varyco.mg', NULL, NULL,
   '$2b$10$e0PcwfpOyxzvAtqrUGKG/.X./muoRRH.7cuzoZogPU/f1byaZhWR6',
   'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 320 DAY, '10:00:00')),
  ('Randria Andrianarivo', 'Randria', 'randria@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 310 DAY, '10:10:00')),
  ('Voahangy Razafimahatratra', 'voahangy', 'voahangy@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 300 DAY, '10:20:00')),
  ('Tiana Andrianjafy', 'tiana', 'tiana@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 280 DAY, '10:30:00')),
  ('Rado Raveloson', 'rado', 'rado@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 5, DATE_ADD(NOW(), INTERVAL 10 MINUTE), TIMESTAMP(CURDATE() - INTERVAL 250 DAY, '10:40:00')),
  ('Haja Rakoto', 'haja', 'haja@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 2, NULL, TIMESTAMP(CURDATE() - INTERVAL 200 DAY, '10:50:00')),
  ('Lalaina Ravelonarivo', 'lalaina', 'lalaina@varyco.mg', '109876543210987654321',
   'https://lh3.googleusercontent.com/a/demo-lalaina', NULL,
   'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 180 DAY, '11:00:00')),
  ('Kanto Rabemananjara', 'kanto', 'kanto@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   NULL, 'serveur', 'en_attente', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '14:20:00')),
  ('Mamy Rakotondrabe', 'mamy', 'mamy@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   NULL, 'cuisinier', 'en_attente', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '09:15:00')),
  ('Sitraka Ravelojaona', 'sitraka', 'sitraka@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   NULL, 'caissier', 'en_attente', 0, NULL, DATE_SUB(NOW(), INTERVAL 300 MINUTE)),
  ('Fenosoa Ranaivo', 'fenosoa', 'fenosoa@varyco.mg', '112233445566778899001',
   'https://lh3.googleusercontent.com/a/demo-fenosoa', NULL,
   NULL, 'serveur', 'en_attente', 0, NULL, DATE_SUB(NOW(), INTERVAL 180 MINUTE)),
  ('Nirina Andrianina', 'nirina', 'nirina@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'inactif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 500 DAY, '08:30:00')),
  ('Jocelyn Rabe', 'jocelyn', 'jocelyn@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'cuisinier', NULL, 'inactif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 480 DAY, '08:40:00')),
  ('Njaka Rasoanaivo', 'njaka', 'njaka@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 170 DAY, '11:10:00')),
  ('Fara Ramanantsoa', 'fara', 'fara@varyco.mg', NULL, NULL,
   '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK',
   'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 160 DAY, '11:20:00'))
AS val
ON DUPLICATE KEY UPDATE
  email = val.email,
  nom = val.nom,
  login = val.login,
  google_id = val.google_id,
  avatar_url = val.avatar_url,
  mot_de_passe_hash = val.mot_de_passe_hash,
  role = val.role,
  role_demande = val.role_demande,
  statut_compte = val.statut_compte,
  tentatives_echec = val.tentatives_echec,
  bloque_jusqua = val.bloque_jusqua;

-- Récapitulatif ---------------------------------------------------------------
SELECT statut_compte, COUNT(*) AS comptes
FROM users
WHERE email LIKE '%@varyco.mg'
GROUP BY statut_compte
ORDER BY statut_compte;
