-- ============================================================================
-- Vary&Co — Jeu de données de démonstration complet
-- ----------------------------------------------------------------------------
-- À importer APRÈS database/schema.sql :
--   mysql -u root -p < database/schema.sql
--   mysql -u root -p < database/seed.sql
--
-- Ce seed couvre tout le secteur de l’application : comptes (tous rôles et
-- statuts), plan de salle (libre/occupée), carte complète, plats du jour,
-- commandes (les 7 statuts), paiements (3 modes, remises, annulation,
-- regroupement de commandes) et journal d’audit.
--
-- Comptes de démonstration :
--   admin@varyco.mg / admin1234           (administrateur)
--   rabe@varyco.mg  / Rabe2026!           (serveur)
--   jean@varyco.mg  / Jean2026!           (caissier)
--   Tous les autres comptes : demo1234
--
-- Le fichier est idempotent (INSERT IGNORE) et prévu pour une base fraîche.
-- Ne pas l’importer sur une base de production contenant de vraies données.
-- ============================================================================

SET NAMES utf8mb4;
USE restaurant_db;

-- ----------------------------------------------------------------------------
-- 1. Utilisateurs — tous les rôles et tous les statuts
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO users (id, nom, login, email, google_id, avatar_url, mot_de_passe_hash, role, role_demande, statut_compte, tentatives_echec, bloque_jusqua, cree_le) VALUES
(1, 'Andry Randria', 'admin', 'admin@varyco.mg', NULL, NULL, '$2b$10$J7BBx3xMruYwMzuFnfTJOuHnjB1VBpL0Dk0uE9fkAEuyDNJBjcr7m', 'admin', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 420 DAY, '08:00:00')),
(2, 'Miora Rakoto', 'serveur', 'serveur@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 400 DAY, '08:10:00')),
(3, 'Hery Rabe', 'cuisine', 'cuisine@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'cuisinier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 390 DAY, '08:20:00')),
(4, 'Fanja Randrianasolo', 'fanja', 'fanja@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'admin', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 380 DAY, '09:00:00')),
(5, 'Tahiry Andriamihaja', 'tahiry', 'tahiry@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 370 DAY, '09:10:00')),
(6, 'Norlande Rakoto', 'norlande', 'norlande@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 360 DAY, '09:20:00')),
(7, 'Rabe lafaratra', 'Rabe', 'rabe@varyco.mg', NULL, NULL, '$2b$10$JusQMmgi5qA32hw/n/QUJuKL7zohRX1AWdFQpoft9dENpv.CIfUTO', 'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 350 DAY, '09:30:00')),
(8, 'Bajio Rakotondrazaka', 'Bajio', 'bajio@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'cuisinier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 340 DAY, '09:40:00')),
(9, 'Soa Ratsimba', 'soa', 'soa@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'cuisinier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 330 DAY, '09:50:00')),
(10, 'Jean Razafindrakoto', 'Jean', 'jean@varyco.mg', NULL, NULL, '$2b$10$e0PcwfpOyxzvAtqrUGKG/.X./muoRRH.7cuzoZogPU/f1byaZhWR6', 'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 320 DAY, '10:00:00')),
(11, 'Randria Andrianarivo', 'Randria', 'randria@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 310 DAY, '10:10:00')),
(12, 'Voahangy Razafimahatratra', 'voahangy', 'voahangy@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 300 DAY, '10:20:00')),
(13, 'Tiana Andrianjafy', 'tiana', 'tiana@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 280 DAY, '10:30:00')),
(14, 'Rado Raveloson', 'rado', 'rado@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 5, DATE_ADD(NOW(), INTERVAL 10 MINUTE), TIMESTAMP(CURDATE() - INTERVAL 250 DAY, '10:40:00')),
(15, 'Haja Rakoto', 'haja', 'haja@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 2, NULL, TIMESTAMP(CURDATE() - INTERVAL 200 DAY, '10:50:00')),
(16, 'Lalaina Ravelonarivo', 'lalaina', 'lalaina@varyco.mg', '109876543210987654321', 'https://lh3.googleusercontent.com/a/demo-lalaina', NULL, 'caissier', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 180 DAY, '11:00:00')),
(17, 'Kanto Rabemananjara', 'kanto', 'kanto@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', NULL, 'serveur', 'en_attente', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '14:20:00')),
(18, 'Mamy Rakotondrabe', 'mamy', 'mamy@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', NULL, 'cuisinier', 'en_attente', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '09:15:00')),
(19, 'Sitraka Ravelojaona', 'sitraka', 'sitraka@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', NULL, 'caissier', 'en_attente', 0, NULL, DATE_SUB(NOW(), INTERVAL 300 MINUTE)),
(20, 'Fenosoa Ranaivo', 'fenosoa', 'fenosoa@varyco.mg', '112233445566778899001', 'https://lh3.googleusercontent.com/a/demo-fenosoa', NULL, NULL, 'serveur', 'en_attente', 0, NULL, DATE_SUB(NOW(), INTERVAL 180 MINUTE)),
(21, 'Nirina Andrianina', 'nirina', 'nirina@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'inactif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 500 DAY, '08:30:00')),
(22, 'Jocelyn Rabe', 'jocelyn', 'jocelyn@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'cuisinier', NULL, 'inactif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 480 DAY, '08:40:00')),
(23, 'Njaka Rasoanaivo', 'njaka', 'njaka@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 170 DAY, '11:10:00')),
(24, 'Fara Ramanantsoa', 'fara', 'fara@varyco.mg', NULL, NULL, '$2b$10$NvnKK8oUnYlNIoKcYQc79OCAoZT41ATDxvhHg3jAh25pIwTKie6UK', 'serveur', NULL, 'actif', 0, NULL, TIMESTAMP(CURDATE() - INTERVAL 160 DAY, '11:20:00'));

-- Les comptes de démonstration sont considérés comme déjà vérifiés (ils ont
-- été créés avant la mise en place de la vérification OTP).
UPDATE users SET email_verifie = 1 WHERE email LIKE '%@varyco.mg';

SET @u_admin = (SELECT id FROM users WHERE email = 'admin@varyco.mg');
SET @u_miora = (SELECT id FROM users WHERE email = 'serveur@varyco.mg');
SET @u_hery = (SELECT id FROM users WHERE email = 'cuisine@varyco.mg');
SET @u_fanja = (SELECT id FROM users WHERE email = 'fanja@varyco.mg');
SET @u_tahiry = (SELECT id FROM users WHERE email = 'tahiry@varyco.mg');
SET @u_norlande = (SELECT id FROM users WHERE email = 'norlande@varyco.mg');
SET @u_rabe = (SELECT id FROM users WHERE email = 'rabe@varyco.mg');
SET @u_bajio = (SELECT id FROM users WHERE email = 'bajio@varyco.mg');
SET @u_soa = (SELECT id FROM users WHERE email = 'soa@varyco.mg');
SET @u_jean = (SELECT id FROM users WHERE email = 'jean@varyco.mg');
SET @u_randria = (SELECT id FROM users WHERE email = 'randria@varyco.mg');
SET @u_voahangy = (SELECT id FROM users WHERE email = 'voahangy@varyco.mg');
SET @u_tiana = (SELECT id FROM users WHERE email = 'tiana@varyco.mg');
SET @u_rado = (SELECT id FROM users WHERE email = 'rado@varyco.mg');
SET @u_haja = (SELECT id FROM users WHERE email = 'haja@varyco.mg');
SET @u_lalaina = (SELECT id FROM users WHERE email = 'lalaina@varyco.mg');
SET @u_kanto = (SELECT id FROM users WHERE email = 'kanto@varyco.mg');
SET @u_mamy = (SELECT id FROM users WHERE email = 'mamy@varyco.mg');
SET @u_sitraka = (SELECT id FROM users WHERE email = 'sitraka@varyco.mg');
SET @u_fenosoa = (SELECT id FROM users WHERE email = 'fenosoa@varyco.mg');
SET @u_nirina = (SELECT id FROM users WHERE email = 'nirina@varyco.mg');
SET @u_jocelyn = (SELECT id FROM users WHERE email = 'jocelyn@varyco.mg');
SET @u_njaka = (SELECT id FROM users WHERE email = 'njaka@varyco.mg');
SET @u_fara = (SELECT id FROM users WHERE email = 'fara@varyco.mg');

-- ----------------------------------------------------------------------------
-- 2. Plan de salle
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO restaurant_tables (id, numero, capacite, etat) VALUES
(1, 1, 6, 'occupee'),
(2, 2, 4, 'occupee'),
(3, 3, 2, 'occupee'),
(4, 4, 5, 'occupee'),
(5, 5, 6, 'occupee'),
(6, 6, 2, 'libre'),
(7, 7, 4, 'occupee'),
(8, 8, 6, 'libre'),
(9, 9, 2, 'libre'),
(10, 10, 4, 'libre'),
(11, 11, 8, 'occupee'),
(12, 12, 4, 'libre');

SET @t1 = (SELECT id FROM restaurant_tables WHERE numero = 1);
SET @t2 = (SELECT id FROM restaurant_tables WHERE numero = 2);
SET @t3 = (SELECT id FROM restaurant_tables WHERE numero = 3);
SET @t4 = (SELECT id FROM restaurant_tables WHERE numero = 4);
SET @t5 = (SELECT id FROM restaurant_tables WHERE numero = 5);
SET @t6 = (SELECT id FROM restaurant_tables WHERE numero = 6);
SET @t7 = (SELECT id FROM restaurant_tables WHERE numero = 7);
SET @t8 = (SELECT id FROM restaurant_tables WHERE numero = 8);
SET @t9 = (SELECT id FROM restaurant_tables WHERE numero = 9);
SET @t10 = (SELECT id FROM restaurant_tables WHERE numero = 10);
SET @t11 = (SELECT id FROM restaurant_tables WHERE numero = 11);
SET @t12 = (SELECT id FROM restaurant_tables WHERE numero = 12);

-- ----------------------------------------------------------------------------
-- 3. Catégories et carte complète (prix en Ariary)
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO categories (id, nom, ordre) VALUES
(1, 'Entrées', 20),
(2, 'Plats', 30),
(3, 'Boissons', 60),
(4, 'Desserts', 70),
(5, 'Petit-déjeuner', 10),
(6, 'Grillades', 40),
(7, 'Accompagnements', 50),
(8, 'Menus & formules', 35);

INSERT IGNORE INTO items (id, categorie_id, nom, prix, disponible, image, description) VALUES
(1, 1, 'Salade César', 6500.00, 1, 'salade-cesar.webp', 'Salade verte, poulet grillé, parmesan, croûtons.'),
(2, 1, 'Soupe du jour', 4000.00, 1, 'soupe-du-jour.webp', 'Soupe maison préparée chaque jour.'),
(3, 1, 'Nuggets de poulet', 5500.00, 1, 'nuggets-poulet.webp', 'Nuggets croustillants avec sauce.'),
(4, 2, 'Burger classique', 8500.00, 1, 'burger-classique.webp', 'Pain brioché, bœuf, fromage, laitue et tomate.'),
(5, 2, 'Poulet rôti', 9200.00, 1, 'poulet-roti.webp', 'Poulet rôti avec légumes et frites.'),
(6, 2, 'Pasta carbonara', 9800.00, 1, 'pasta-carbonara.webp', 'Pâtes à la crème, bacon et parmesan.'),
(7, 2, 'Poisson grillé', 10500.00, 0, 'poisson-grille.webp', 'Poisson du jour servi avec légumes.'),
(8, 2, 'Ravitoto sy henakisoa', 7800.00, 1, 'ravitoto-sy-henakisoa.webp', 'Ravitoto traditionnel servi avec accompagnement local.'),
(9, 3, 'Eau minérale 50cl', 1500.00, 1, 'eau-minerale.webp', 'Eau gazeuse ou plate.'),
(10, 3, 'Coca-Cola 33cl', 2200.00, 1, 'coca-cola.webp', 'Boisson gazeuse classique.'),
(11, 3, 'Jus d’orange', 2500.00, 1, 'jus-d-orange.webp', 'Jus frais pressé.'),
(12, 3, 'Thé glacé', 2000.00, 1, 'the-glace.webp', 'Boisson rafraîchissante.'),
(13, 4, 'Brownie au chocolat', 3500.00, 1, 'brownie-au-chocolat.webp', 'Dessert gourmand au chocolat.'),
(14, 4, 'Crème brûlée', 4200.00, 1, 'creme-brulee.webp', 'Crème vanillée caramélisée.'),
(15, 4, 'Mousse aux fruits', 3700.00, 1, 'mousse-aux-fruits.webp', 'Dessert léger et frais.'),
(16, 2, 'Romazava', 8800.00, 1, 'romazava.webp', 'Spécialité locale riche et parfumée.'),
(17, 2, 'Zebu grillé', 11000.00, 1, 'zebu-grille.webp', 'Viande de zébu grillée servie avec accompagnement local.'),
(18, 5, 'Mofo gasy', 1000.00, 1, NULL, 'Beignets de riz traditionnels (4 pièces).'),
(19, 5, 'Vary amin’anana', 3500.00, 1, NULL, 'Riz au bouillon et légumes verts.'),
(20, 5, 'Omelette nature', 3000.00, 1, NULL, 'Œufs battus, sel et poivre.'),
(21, 5, 'Pain, beurre et confiture', 2500.00, 1, NULL, 'Tartines servies avec confiture maison.'),
(22, 3, 'Café noir malgache', 1800.00, 1, NULL, 'Café local serré.'),
(23, 3, 'Thé citronnelle', 1500.00, 1, 'the-glace.webp', 'Infusion de citronnelle fraîche.'),
(24, 1, 'Sambos bœuf (3 pièces)', 2500.00, 1, NULL, 'Petits triangles frits à la viande.'),
(25, 4, 'Mofo akondro (4 pièces)', 2000.00, 1, NULL, 'Beignets de banane.'),
(26, 2, 'Henakisoa sy amalona', 12000.00, 1, 'ravitoto-sy-henakisoa.webp', 'Porc et anguille mijotés aux épices.'),
(27, 2, 'Spaghetti bolognaise', 8500.00, 1, 'pasta-carbonara.webp', 'Pâtes à la sauce tomate et viande hachée.'),
(28, 2, 'Riz cantonais', 9000.00, 1, 'riz-saute-vegetarien.webp', 'Riz sauté aux légumes et omelette.'),
(29, 2, 'Poulet au coco', 9500.00, 1, 'poulet-roti.webp', 'Poulet mijoté au lait de coco et gingembre.'),
(30, 6, 'Kitoza grillé', 9500.00, 1, 'zebu-grille.webp', 'Viande séchée puis grillée, servie avec lasary.'),
(31, 6, 'Brochettes de zébu', 8000.00, 0, 'zebu-grille.webp', 'Brochettes marinées grillées au feu de bois.'),
(32, 6, 'Poulet grillé au feu de bois', 10000.00, 1, 'poulet-grille.webp', 'Poulet entier mariné et grillé.'),
(33, 6, 'Saucisses grillées', 7000.00, 1, 'item-placeholder.svg', 'Saucisses locales accompagnées de frites.'),
(34, 6, 'Poisson entier grillé', 12500.00, 1, 'poisson-grille.webp', 'Poisson entier grillé, sauce citron.'),
(35, 7, 'Frites maison', 3000.00, 1, NULL, 'Pommes de terre fraîches.'),
(36, 7, 'Riz blanc', 2000.00, 1, NULL, 'Portion de riz parfumé.'),
(37, 7, 'Lasary légumes', 1500.00, 1, NULL, 'Pickles de légumes frais.'),
(38, 4, 'Banane flambée', 4500.00, 1, NULL, 'Banane caramelisée flambée au rhum.'),
(39, 4, 'Yaourt maison', 3000.00, 0, NULL, 'Yaourt nature servi avec miel.'),
(40, 4, 'Salade de fruits frais', 4000.00, 1, 'mousse-aux-fruits.webp', 'Fruits de saison découpés.'),
(41, 3, 'THB 33cl', 3500.00, 1, NULL, 'Bière locale bien fraîche.'),
(42, 3, 'Bonbon Anglais 33cl', 2200.00, 1, 'coca-cola.webp', 'Soda local.'),
(43, 3, 'Eau minérale 1,5L', 3000.00, 1, 'eau-minerale.webp', 'Bouteille d’eau familiale.'),
(44, 3, 'Rhum arrangé (verre)', 4000.00, 1, NULL, 'Rhum artisanal aux fruits.'),
(45, 8, 'Menu enfant', 8000.00, 1, 'burger-classique.webp', 'Burger, frites et jus d’orange.'),
(46, 8, 'Formule déjeuner', 12000.00, 1, 'poulet-grille.webp', 'Plat du jour, boisson et dessert.'),
(47, 8, 'Menu du jour complet', 15000.00, 1, NULL, 'Entrée, plat et dessert du jour.'),
(48, 2, 'Pizza margherita', 10000.00, 1, NULL, 'Tomate, fromage et basilic.'),
(49, 2, 'Pizza quatre fromages', 12000.00, 1, NULL, 'Fromages variés et crème fraîche.'),
(50, 2, 'Poulet Yassa', 9000.00, 1, 'poulet-roti.webp', 'Poulet mariné au citron et oignons.');

-- ----------------------------------------------------------------------------
-- 4. Plats du jour (aujourd’hui + historique)
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO plats_du_jour (article_id, date_jour, ordre) VALUES
(16, CURDATE(), 1),
(17, CURDATE(), 2),
(26, CURDATE(), 3),
(47, CURDATE(), 4),
(8, CURDATE() - INTERVAL 1 DAY, 1),
(29, CURDATE() - INTERVAL 1 DAY, 2),
(34, CURDATE() - INTERVAL 1 DAY, 3),
(16, CURDATE() - INTERVAL 2 DAY, 1),
(30, CURDATE() - INTERVAL 2 DAY, 2),
(46, CURDATE() - INTERVAL 2 DAY, 3),
(17, CURDATE() - INTERVAL 3 DAY, 1),
(26, CURDATE() - INTERVAL 3 DAY, 2),
(47, CURDATE() - INTERVAL 3 DAY, 3),
(8, CURDATE() - INTERVAL 6 DAY, 1),
(32, CURDATE() - INTERVAL 6 DAY, 2),
(50, CURDATE() - INTERVAL 6 DAY, 3),
(16, CURDATE() - INTERVAL 10 DAY, 1),
(29, CURDATE() - INTERVAL 10 DAY, 2);

-- ----------------------------------------------------------------------------
-- 5. Commandes — aujourd’hui : envoyee, recue, en_preparation, pret, servie,
--    payee et annulee. L’historique alimente les graphiques de recettes.
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO orders (id, table_id, serveur_id, statut, remarque, motif_annulation, cree_le, recu_le, pret_le, servi_le) VALUES
(1, @t1, @u_miora, 'servie', '2 couverts, client pressé', NULL, TIMESTAMP(CURDATE(), '11:25:00'), TIMESTAMP(CURDATE(), '11:28:00'), TIMESTAMP(CURDATE(), '11:45:00'), TIMESTAMP(CURDATE(), '11:52:00')),
(2, @t2, @u_tahiry, 'pret', 'Sans ail', NULL, TIMESTAMP(CURDATE(), '11:48:00'), TIMESTAMP(CURDATE(), '11:50:00'), TIMESTAMP(CURDATE(), '12:05:00'), NULL),
(3, @t3, @u_njaka, 'en_preparation', NULL, NULL, TIMESTAMP(CURDATE(), '11:55:00'), TIMESTAMP(CURDATE(), '11:57:00'), NULL, NULL),
(4, @t4, @u_fara, 'recue', NULL, NULL, TIMESTAMP(CURDATE(), '12:02:00'), TIMESTAMP(CURDATE(), '12:04:00'), NULL, NULL),
(5, @t5, @u_miora, 'envoyee', 'Sans piment', NULL, TIMESTAMP(CURDATE(), '12:10:00'), NULL, NULL, NULL),
(6, @t7, @u_tahiry, 'servie', NULL, NULL, TIMESTAMP(CURDATE(), '11:10:00'), TIMESTAMP(CURDATE(), '11:12:00'), TIMESTAMP(CURDATE(), '11:28:00'), TIMESTAMP(CURDATE(), '11:35:00')),
(7, @t7, @u_tahiry, 'servie', NULL, NULL, TIMESTAMP(CURDATE(), '11:40:00'), TIMESTAMP(CURDATE(), '11:42:00'), TIMESTAMP(CURDATE(), '11:55:00'), TIMESTAMP(CURDATE(), '12:02:00')),
(8, @t6, @u_njaka, 'annulee', NULL, 'Client a dû partir avant le service', TIMESTAMP(CURDATE(), '11:00:00'), NULL, NULL, NULL),
(9, @t6, @u_njaka, 'payee', NULL, NULL, TIMESTAMP(CURDATE(), '08:10:00'), TIMESTAMP(CURDATE(), '08:12:00'), TIMESTAMP(CURDATE(), '08:25:00'), TIMESTAMP(CURDATE(), '08:30:00')),
(10, @t11, @u_fara, 'pret', NULL, NULL, TIMESTAMP(CURDATE(), '11:58:00'), TIMESTAMP(CURDATE(), '12:00:00'), TIMESTAMP(CURDATE(), '12:18:00'), NULL),
(11, @t1, @u_miora, 'payee', NULL, NULL, TIMESTAMP(CURDATE(), '07:45:00'), TIMESTAMP(CURDATE(), '07:47:00'), TIMESTAMP(CURDATE(), '08:00:00'), TIMESTAMP(CURDATE(), '08:05:00')),
(12, @t9, @u_tahiry, 'payee', NULL, NULL, TIMESTAMP(CURDATE(), '10:20:00'), TIMESTAMP(CURDATE(), '10:22:00'), TIMESTAMP(CURDATE(), '10:40:00'), TIMESTAMP(CURDATE(), '10:48:00')),
(13, @t10, @u_njaka, 'annulee', NULL, 'Rupture d’ingrédient signalée par la cuisine', TIMESTAMP(CURDATE(), '10:30:00'), TIMESTAMP(CURDATE(), '10:32:00'), NULL, NULL),
(14, @t8, @u_fara, 'payee', NULL, NULL, TIMESTAMP(CURDATE(), '12:00:00'), TIMESTAMP(CURDATE(), '12:02:00'), TIMESTAMP(CURDATE(), '12:15:00'), TIMESTAMP(CURDATE(), '12:20:00')),
(15, @t12, @u_rabe, 'payee', 'Commande à emporter', NULL, TIMESTAMP(CURDATE(), '12:05:00'), TIMESTAMP(CURDATE(), '12:07:00'), TIMESTAMP(CURDATE(), '12:20:00'), TIMESTAMP(CURDATE(), '12:28:00')),
(16, @t2, @u_norlande, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '11:30:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '11:32:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '11:50:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '11:58:00')),
(17, @t5, @u_miora, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:10:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:12:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:30:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:38:00')),
(18, @t7, @u_tahiry, 'payee', 'Table anniversaire', NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:15:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:17:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:35:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:42:00')),
(19, @t7, @u_tahiry, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:45:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:47:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:58:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:05:00')),
(20, @t10, @u_njaka, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:20:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:22:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:40:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:48:00')),
(21, @t12, @u_fara, 'annulee', NULL, 'Client a annulé après le lancement en cuisine', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:50:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:52:00'), NULL, NULL),
(22, @t3, @u_rabe, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:00:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:02:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:18:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:25:00')),
(23, @t8, @u_tahiry, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:10:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:12:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:30:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:38:00')),
(24, @t9, @u_njaka, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:20:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:22:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:40:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:48:00')),
(25, @t4, @u_fara, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:30:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:32:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:50:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:58:00')),
(26, @t1, @u_miora, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '11:45:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '11:47:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:05:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:12:00')),
(27, @t4, @u_rabe, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:05:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:07:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:28:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:35:00')),
(28, @t6, @u_tahiry, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:30:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:32:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:50:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:58:00')),
(29, @t9, @u_njaka, 'annulee', NULL, 'Table finalement non occupée', TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:40:00'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '12:42:00'), NULL, NULL),
(30, @t2, @u_norlande, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '11:55:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '11:57:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:15:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:22:00')),
(31, @t11, @u_fara, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:20:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:22:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:45:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:52:00')),
(32, @t5, @u_miora, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:35:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:37:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '12:55:00'), TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '13:02:00')),
(33, @t1, @u_rabe, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '12:00:00'), TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '12:02:00'), TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '12:20:00'), TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '12:28:00')),
(34, @t7, @u_tahiry, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '12:40:00'), TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '12:42:00'), TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '13:00:00'), TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '13:08:00')),
(35, @t4, @u_norlande, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '12:10:00'), TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '12:12:00'), TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '12:30:00'), TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '12:38:00')),
(36, @t2, @u_miora, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '12:50:00'), TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '12:52:00'), TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '13:10:00'), TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '13:18:00')),
(37, @t11, @u_fara, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '12:15:00'), TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '12:17:00'), TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '12:40:00'), TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '12:50:00')),
(38, @t6, @u_tahiry, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '12:45:00'), TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '12:47:00'), TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '13:05:00'), TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '13:12:00')),
(39, @t1, @u_rabe, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '11:50:00'), TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '11:52:00'), TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '12:10:00'), TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '12:18:00')),
(40, @t8, @u_miora, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '12:30:00'), TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '12:32:00'), TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '12:50:00'), TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '12:58:00')),
(41, @t3, @u_norlande, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '12:20:00'), TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '12:22:00'), TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '12:40:00'), TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '12:48:00')),
(42, @t12, @u_fara, 'payee', NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '13:00:00'), TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '13:02:00'), TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '13:20:00'), TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '13:28:00'));

-- ----------------------------------------------------------------------------
-- 6. Lignes de commande (prix figés au moment de la commande)
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO order_items (id, order_id, item_id, quantite, prix_unitaire, remarque) VALUES
(1, 1, 1, 2, 6500.00, NULL),
(2, 1, 17, 1, 11000.00, NULL),
(3, 1, 10, 2, 2200.00, NULL),
(4, 1, 9, 1, 1500.00, NULL),
(5, 2, 5, 2, 9200.00, 'Sans ail'),
(6, 2, 35, 2, 3000.00, NULL),
(7, 2, 11, 2, 2500.00, NULL),
(8, 3, 8, 1, 7800.00, NULL),
(9, 3, 16, 1, 8800.00, NULL),
(10, 3, 36, 2, 2000.00, NULL),
(11, 4, 4, 1, 8500.00, 'Cuisson à point'),
(12, 4, 35, 1, 3000.00, NULL),
(13, 4, 10, 1, 2200.00, NULL),
(14, 5, 7, 2, 10500.00, 'Sans piment'),
(15, 5, 37, 1, 1500.00, NULL),
(16, 5, 43, 1, 3000.00, NULL),
(17, 6, 29, 2, 9500.00, 'Bien épicé'),
(18, 6, 36, 2, 2000.00, NULL),
(19, 6, 42, 2, 2200.00, NULL),
(20, 7, 38, 2, 4500.00, 'À partager'),
(21, 7, 22, 2, 1800.00, NULL),
(22, 8, 3, 1, 5500.00, NULL),
(23, 8, 10, 1, 2200.00, NULL),
(24, 9, 20, 1, 3000.00, NULL),
(25, 9, 18, 2, 1000.00, NULL),
(26, 9, 22, 2, 1800.00, NULL),
(27, 10, 30, 1, 9500.00, NULL),
(28, 10, 35, 1, 3000.00, NULL),
(29, 10, 23, 1, 1500.00, NULL),
(30, 11, 19, 1, 3500.00, NULL),
(31, 11, 23, 1, 1500.00, NULL),
(32, 12, 47, 1, 15000.00, NULL),
(33, 12, 43, 1, 3000.00, NULL),
(34, 13, 34, 1, 12500.00, NULL),
(35, 13, 36, 1, 2000.00, NULL),
(36, 14, 1, 1, 6500.00, NULL),
(37, 14, 6, 1, 9800.00, 'Sans bacon'),
(38, 14, 9, 1, 1500.00, NULL),
(39, 15, 45, 2, 8000.00, NULL),
(40, 15, 35, 2, 3000.00, NULL),
(41, 15, 42, 2, 2200.00, NULL),
(42, 16, 47, 2, 15000.00, 'Une sans porc'),
(43, 16, 43, 2, 3000.00, NULL),
(44, 16, 22, 2, 1800.00, NULL),
(45, 17, 17, 3, 11000.00, NULL),
(46, 17, 35, 3, 3000.00, NULL),
(47, 17, 10, 3, 2200.00, NULL),
(48, 17, 13, 2, 3500.00, NULL),
(49, 18, 29, 2, 9500.00, 'Sans gingembre'),
(50, 18, 36, 2, 2000.00, NULL),
(51, 18, 11, 2, 2500.00, NULL),
(52, 19, 38, 2, 4500.00, NULL),
(53, 19, 22, 2, 1800.00, NULL),
(54, 20, 48, 1, 10000.00, NULL),
(55, 20, 10, 1, 2200.00, NULL),
(56, 21, 34, 1, 12500.00, NULL),
(57, 21, 36, 1, 2000.00, NULL),
(58, 22, 1, 1, 6500.00, NULL),
(59, 22, 6, 1, 9800.00, NULL),
(60, 22, 9, 1, 1500.00, NULL),
(61, 23, 4, 2, 8500.00, NULL),
(62, 23, 35, 2, 3000.00, NULL),
(63, 23, 10, 2, 2200.00, NULL),
(64, 24, 16, 1, 8800.00, NULL),
(65, 24, 8, 1, 7800.00, NULL),
(66, 24, 36, 2, 2000.00, NULL),
(67, 25, 47, 1, 15000.00, NULL),
(68, 25, 43, 1, 3000.00, NULL),
(69, 26, 45, 2, 8000.00, NULL),
(70, 26, 35, 2, 3000.00, NULL),
(71, 26, 42, 2, 2200.00, NULL),
(72, 27, 16, 2, 8800.00, NULL),
(73, 27, 8, 2, 7800.00, NULL),
(74, 27, 36, 4, 2000.00, NULL),
(75, 27, 41, 2, 3500.00, NULL),
(76, 28, 32, 2, 10000.00, NULL),
(77, 28, 37, 2, 1500.00, NULL),
(78, 28, 43, 1, 3000.00, NULL),
(79, 29, 3, 1, 5500.00, NULL),
(80, 29, 10, 1, 2200.00, NULL),
(81, 30, 4, 2, 8500.00, NULL),
(82, 30, 35, 2, 3000.00, NULL),
(83, 30, 10, 2, 2200.00, NULL),
(84, 31, 30, 3, 9500.00, 'Bien cuit'),
(85, 31, 31, 3, 8000.00, NULL),
(86, 31, 41, 3, 3500.00, NULL),
(87, 31, 44, 1, 4000.00, NULL),
(88, 32, 47, 1, 15000.00, NULL),
(89, 32, 40, 1, 4000.00, NULL),
(90, 32, 43, 1, 3000.00, NULL),
(91, 33, 17, 2, 11000.00, NULL),
(92, 33, 35, 2, 3000.00, NULL),
(93, 33, 10, 2, 2200.00, NULL),
(94, 34, 6, 2, 9800.00, NULL),
(95, 34, 1, 1, 6500.00, NULL),
(96, 34, 9, 2, 1500.00, NULL),
(97, 35, 29, 3, 9500.00, NULL),
(98, 35, 36, 3, 2000.00, NULL),
(99, 35, 11, 3, 2500.00, NULL),
(100, 36, 47, 2, 15000.00, NULL),
(101, 36, 13, 2, 3500.00, NULL),
(102, 36, 22, 2, 1800.00, NULL),
(103, 37, 34, 3, 12500.00, 'Sans sauce'),
(104, 37, 36, 3, 2000.00, NULL),
(105, 37, 37, 3, 1500.00, NULL),
(106, 37, 41, 3, 3500.00, NULL),
(107, 38, 8, 2, 7800.00, NULL),
(108, 38, 16, 2, 8800.00, NULL),
(109, 38, 43, 2, 3000.00, NULL),
(110, 39, 45, 1, 8000.00, NULL),
(111, 39, 35, 1, 3000.00, NULL),
(112, 39, 11, 1, 2500.00, NULL),
(113, 40, 17, 1, 11000.00, NULL),
(114, 40, 16, 1, 8800.00, NULL),
(115, 40, 10, 2, 2200.00, NULL),
(116, 41, 4, 1, 8500.00, NULL),
(117, 41, 35, 1, 3000.00, NULL),
(118, 41, 12, 1, 2000.00, NULL),
(119, 42, 30, 2, 9500.00, NULL),
(120, 42, 31, 2, 8000.00, NULL),
(121, 42, 41, 2, 3500.00, NULL);

-- ----------------------------------------------------------------------------
-- 7. Paiements — 3 modes, remises, paiement multi-commandes et annulation.
--    Le sous-total est calculé à partir des lignes réellement liées.
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  1, @t6, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000001', TIMESTAMP(CURDATE(), '08:55:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (9)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  2, @t1, @u_voahangy,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000002', TIMESTAMP(CURDATE(), '08:20:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (11)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  3, @t9, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'valide', 'RC000003', TIMESTAMP(CURDATE(), '11:15:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (12)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  4, @t8, @u_tiana,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000004', TIMESTAMP(CURDATE(), '12:50:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (14)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  5, @t12, @u_jean,
  s.total,
  1000.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 1000.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000005', TIMESTAMP(CURDATE(), '13:00:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (15)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  6, @t2, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000006', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '12:30:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (16)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  7, @t5, @u_jean,
  s.total,
  3000.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 3000.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000007', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:20:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (17)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  8, @t7, @u_tiana,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000008', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:30:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (18, 19)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  9, @t10, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'valide', 'RC000009', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:10:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (20)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  10, @t3, @u_voahangy,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000010', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '14:00:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (22)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  11, @t8, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000011', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '14:15:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (23)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  12, @t9, @u_tiana,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000012', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '14:10:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (24)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  13, @t4, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'annule', 'RC000013', TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '14:20:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (25)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  14, @t1, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000014', TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '13:00:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (26)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  15, @t4, @u_voahangy,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000015', TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '13:40:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (27)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  16, @t6, @u_tiana,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'valide', 'RC000016', TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '14:10:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (28)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  17, @t2, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000017', TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '13:10:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (30)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  18, @t11, @u_jean,
  s.total,
  5000.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 5000.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'valide', 'RC000018', TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '14:30:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (31)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  19, @t5, @u_voahangy,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000019', TIMESTAMP(CURDATE() - INTERVAL 3 DAY, '13:50:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (32)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  20, @t1, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000020', TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '13:20:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (33)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  21, @t7, @u_tiana,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'valide', 'RC000021', TIMESTAMP(CURDATE() - INTERVAL 6 DAY, '14:05:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (34)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  22, @t4, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000022', TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '13:45:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (35)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  23, @t2, @u_voahangy,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000023', TIMESTAMP(CURDATE() - INTERVAL 10 DAY, '14:00:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (36)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  24, @t11, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000024', TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '14:10:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (37)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  25, @t6, @u_tiana,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'valide', 'RC000025', TIMESTAMP(CURDATE() - INTERVAL 20 DAY, '13:30:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (38)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  26, @t1, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000026', TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '12:50:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (39)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  27, @t8, @u_voahangy,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'mobile_money', 'valide', 'RC000027', TIMESTAMP(CURDATE() - INTERVAL 35 DAY, '13:20:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (40)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  28, @t3, @u_jean,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'especes', 'valide', 'RC000028', TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '13:00:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (41)) AS s
WHERE s.total > 0;

INSERT IGNORE INTO payments (id, table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le)
SELECT
  29, @t12, @u_tiana,
  s.total,
  0.00,
  ROUND(s.total * 0.18, 2),
  ROUND(s.total - 0.00 + ROUND(s.total * 0.18, 2), 2),
  'carte', 'valide', 'RC000029', TIMESTAMP(CURDATE() - INTERVAL 45 DAY, '13:40:00')
FROM (SELECT COALESCE(SUM(quantite * prix_unitaire), 0) AS total FROM order_items WHERE order_id IN (42)) AS s
WHERE s.total > 0;

-- Rattachement commandes ↔ paiements (un paiement peut couvrir plusieurs commandes).
INSERT IGNORE INTO payment_orders (payment_id, order_id) VALUES
(1, 9),
(2, 11),
(3, 12),
(4, 14),
(5, 15),
(6, 16),
(7, 17),
(8, 18),
(8, 19),
(9, 20),
(10, 22),
(11, 23),
(12, 24),
(13, 25),
(14, 26),
(15, 27),
(16, 28),
(17, 30),
(18, 31),
(19, 32),
(20, 33),
(21, 34),
(22, 35),
(23, 36),
(24, 37),
(25, 38),
(26, 39),
(27, 40),
(28, 41),
(29, 42);

-- ----------------------------------------------------------------------------
-- 8. Journal d’audit — toutes les actions sensibles de l’application
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO audit_log (id, user_id, action, cible, detail, cree_le) VALUES
(1, @u_admin, 'password_change', 'users', JSON_OBJECT('login', 'admin', 'changed', TRUE), TIMESTAMP(CURDATE() - INTERVAL 420 DAY, '09:00:00')),
(2, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 2, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 400 DAY, '08:10:00')),
(3, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 3, 'role', 'cuisinier', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 390 DAY, '08:20:00')),
(4, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 4, 'role', 'admin', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 380 DAY, '09:00:00')),
(5, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 5, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 370 DAY, '09:10:00')),
(6, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 6, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 360 DAY, '09:20:00')),
(7, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 7, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 350 DAY, '09:30:00')),
(8, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 8, 'role', 'cuisinier', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 340 DAY, '09:40:00')),
(9, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 9, 'role', 'cuisinier', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 330 DAY, '09:50:00')),
(10, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 10, 'role', 'caissier', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 320 DAY, '10:00:00')),
(11, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 11, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 310 DAY, '10:10:00')),
(12, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 12, 'role', 'caissier', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 300 DAY, '10:20:00')),
(13, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 13, 'role', 'caissier', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 280 DAY, '10:30:00')),
(14, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 14, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 250 DAY, '10:40:00')),
(15, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 15, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 200 DAY, '10:50:00')),
(16, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 16, 'role', 'caissier', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 180 DAY, '11:00:00')),
(17, @u_admin, 'user_deactivate', 'users', JSON_OBJECT('targetUserId', 21, 'statut_compte', 'inactif'), TIMESTAMP(CURDATE() - INTERVAL 150 DAY, '17:00:00')),
(18, @u_admin, 'user_deactivate', 'users', JSON_OBJECT('targetUserId', 22, 'statut_compte', 'inactif'), TIMESTAMP(CURDATE() - INTERVAL 140 DAY, '17:05:00')),
(19, @u_admin, 'user_update', 'users', JSON_OBJECT('targetUserId', 15, 'changes', JSON_OBJECT('role', 'serveur')), TIMESTAMP(CURDATE() - INTERVAL 100 DAY, '10:00:00')),
(20, NULL, 'register', 'users', JSON_OBJECT('userId', 17, 'login', 'kanto', 'email', 'kanto@varyco.mg', 'role_demande', 'serveur', 'statut_compte', 'en_attente'), TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '14:20:00')),
(21, NULL, 'register', 'users', JSON_OBJECT('userId', 18, 'login', 'mamy', 'email', 'mamy@varyco.mg', 'role_demande', 'cuisinier', 'statut_compte', 'en_attente'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '09:15:00')),
(22, NULL, 'register', 'users', JSON_OBJECT('userId', 19, 'login', 'sitraka', 'email', 'sitraka@varyco.mg', 'role_demande', 'caissier', 'statut_compte', 'en_attente'), DATE_SUB(NOW(), INTERVAL 300 MINUTE)),
(23, NULL, 'register_google', 'users', JSON_OBJECT('userId', 20, 'login', 'fenosoa', 'email', 'fenosoa@varyco.mg', 'role_demande', 'serveur', 'statut_compte', 'en_attente'), DATE_SUB(NOW(), INTERVAL 180 MINUTE)),
(24, @u_haja, 'login_failed', 'users', JSON_OBJECT('login', 'haja', 'tentatives_echec', 1), TIMESTAMP(CURDATE() - INTERVAL 30 DAY, '08:02:00')),
(25, @u_haja, 'login_failed', 'users', JSON_OBJECT('login', 'haja', 'tentatives_echec', 2), TIMESTAMP(CURDATE() - INTERVAL 30 DAY, '08:03:00')),
(26, @u_rado, 'login_failed_block', 'users', JSON_OBJECT('login', 'rado', 'tentatives_echec', 5), DATE_SUB(NOW(), INTERVAL 5 MINUTE)),
(27, @u_miora, 'login', 'users', JSON_OBJECT('login', 'serveur', 'success', TRUE, 'provider', 'password'), TIMESTAMP(CURDATE(), '07:30:00')),
(28, @u_hery, 'login', 'users', JSON_OBJECT('login', 'cuisine', 'success', TRUE, 'provider', 'password'), TIMESTAMP(CURDATE(), '07:40:00')),
(29, @u_jean, 'login', 'users', JSON_OBJECT('login', 'Jean', 'success', TRUE, 'provider', 'password'), TIMESTAMP(CURDATE(), '08:00:00')),
(30, @u_admin, 'login', 'users', JSON_OBJECT('login', 'admin', 'success', TRUE, 'provider', 'password'), TIMESTAMP(CURDATE(), '07:15:00')),
(31, @u_admin, 'table_create', 'restaurant_tables', JSON_OBJECT('id', 11, 'numero', 11, 'capacite', 8), TIMESTAMP(CURDATE() - INTERVAL 120 DAY, '10:00:00')),
(32, @u_admin, 'table_create', 'restaurant_tables', JSON_OBJECT('id', 12, 'numero', 12, 'capacite', 4), TIMESTAMP(CURDATE() - INTERVAL 90 DAY, '10:00:00')),
(33, @u_admin, 'table_update', 'restaurant_tables', JSON_OBJECT('id', 11, 'changes', JSON_OBJECT('capacite', 8)), TIMESTAMP(CURDATE() - INTERVAL 60 DAY, '11:00:00')),
(34, @u_admin, 'table_delete', 'restaurant_tables', JSON_OBJECT('id', 99, 'numero', 13), TIMESTAMP(CURDATE() - INTERVAL 150 DAY, '12:00:00')),
(35, @u_admin, 'item_create', 'items', JSON_OBJECT('id', 48, 'nom', 'Pizza margherita', 'categorie_id', 2), TIMESTAMP(CURDATE() - INTERVAL 80 DAY, '09:00:00')),
(36, @u_admin, 'item_create', 'items', JSON_OBJECT('id', 49, 'nom', 'Pizza quatre fromages', 'categorie_id', 2), TIMESTAMP(CURDATE() - INTERVAL 80 DAY, '09:05:00')),
(37, @u_admin, 'item_create', 'items', JSON_OBJECT('id', 50, 'nom', 'Poulet Yassa', 'categorie_id', 2), TIMESTAMP(CURDATE() - INTERVAL 75 DAY, '09:10:00')),
(38, @u_admin, 'item_update', 'items', JSON_OBJECT('id', 3, 'changes', JSON_OBJECT('prix', 5500)), TIMESTAMP(CURDATE() - INTERVAL 70 DAY, '10:00:00')),
(39, @u_admin, 'item_delete', 'items', JSON_OBJECT('id', 98, 'nom', 'Ancien menu test'), TIMESTAMP(CURDATE() - INTERVAL 65 DAY, '10:30:00')),
(40, @u_admin, 'item_image_upload', 'items', JSON_OBJECT('id', 1, 'image', 'salade-cesar.webp'), TIMESTAMP(CURDATE() - INTERVAL 60 DAY, '11:00:00')),
(41, @u_admin, 'item_availability_update', 'items', JSON_OBJECT('id', 31, 'disponible', 0), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '11:30:00')),
(42, @u_admin, 'item_availability_update', 'items', JSON_OBJECT('id', 39, 'disponible', 0), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '11:35:00')),
(43, @u_admin, 'item_availability_update', 'items', JSON_OBJECT('id', 7, 'disponible', 0), TIMESTAMP(CURDATE(), '12:12:00')),
(44, @u_admin, 'specials_replace', 'plats_du_jour', JSON_OBJECT('date', DATE_FORMAT(CURDATE(), '%Y-%m-%d'), 'count', 4), TIMESTAMP(CURDATE(), '10:50:00')),
(45, @u_admin, 'special_delete', 'plats_du_jour', JSON_OBJECT('id', 99, 'date_jour', DATE_FORMAT(CURDATE() - INTERVAL 1 DAY, '%Y-%m-%d')), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '10:55:00')),
(46, @u_miora, 'order_create', 'orders', JSON_OBJECT('orderId', 1, 'tableId', 1, 'serveurId', 2), TIMESTAMP(CURDATE(), '11:25:00')),
(47, @u_hery, 'order_status_update', 'orders', JSON_OBJECT('order_id', 1, 'status', 'recue'), TIMESTAMP(CURDATE(), '11:28:00')),
(48, @u_hery, 'order_status_update', 'orders', JSON_OBJECT('order_id', 1, 'status', 'en_preparation'), TIMESTAMP(CURDATE(), '11:35:00')),
(49, @u_hery, 'order_status_update', 'orders', JSON_OBJECT('order_id', 1, 'status', 'pret'), TIMESTAMP(CURDATE(), '11:45:00')),
(50, @u_miora, 'order_status_update', 'orders', JSON_OBJECT('order_id', 1, 'status', 'servie'), TIMESTAMP(CURDATE(), '11:52:00')),
(51, @u_miora, 'order_item_add', 'order_items', JSON_OBJECT('order_id', 1, 'item_id', 10, 'quantite', 2), TIMESTAMP(CURDATE(), '11:30:00')),
(52, @u_miora, 'order_create', 'orders', JSON_OBJECT('orderId', 2, 'tableId', 2, 'serveurId', 5), TIMESTAMP(CURDATE(), '11:48:00')),
(53, @u_tahiry, 'order_create', 'orders', JSON_OBJECT('orderId', 6, 'tableId', 7, 'serveurId', 5), TIMESTAMP(CURDATE(), '11:10:00')),
(54, @u_tahiry, 'order_create', 'orders', JSON_OBJECT('orderId', 7, 'tableId', 7, 'serveurId', 5), TIMESTAMP(CURDATE(), '11:40:00')),
(55, @u_njaka, 'order_create', 'orders', JSON_OBJECT('orderId', 8, 'tableId', 6, 'serveurId', 6), TIMESTAMP(CURDATE(), '11:00:00')),
(56, @u_njaka, 'order_cancel', 'orders', JSON_OBJECT('order_id', 8, 'motif', 'Client a dû partir avant le service'), TIMESTAMP(CURDATE(), '11:05:00')),
(57, @u_njaka, 'order_create', 'orders', JSON_OBJECT('orderId', 13, 'tableId', 10, 'serveurId', 6), TIMESTAMP(CURDATE(), '10:30:00')),
(58, @u_admin, 'order_cancel_admin', 'orders', JSON_OBJECT('order_id', 13, 'motif', 'Rupture d’ingrédient signalée par la cuisine'), TIMESTAMP(CURDATE(), '10:45:00')),
(59, @u_fara, 'order_create', 'orders', JSON_OBJECT('orderId', 10, 'tableId', 11, 'serveurId', 7), TIMESTAMP(CURDATE(), '11:58:00')),
(60, @u_fara, 'order_create', 'orders', JSON_OBJECT('orderId', 14, 'tableId', 8, 'serveurId', 7), TIMESTAMP(CURDATE(), '12:00:00')),
(61, @u_rabe, 'order_create', 'orders', JSON_OBJECT('orderId', 15, 'tableId', 12, 'serveurId', 7), TIMESTAMP(CURDATE(), '12:05:00')),
(62, @u_jean, 'payment_create', 'payments', JSON_OBJECT('payment_id', 2, 'table_id', 1, 'total', 5900, 'mode', 'mobile_money'), TIMESTAMP(CURDATE(), '08:20:00')),
(63, @u_jean, 'payment_create', 'payments', JSON_OBJECT('payment_id', 1, 'table_id', 6, 'total', 10148, 'mode', 'especes'), TIMESTAMP(CURDATE(), '08:55:00')),
(64, @u_jean, 'payment_create', 'payments', JSON_OBJECT('payment_id', 3, 'table_id', 9, 'total', 21240, 'mode', 'carte'), TIMESTAMP(CURDATE(), '11:15:00')),
(65, @u_tiana, 'payment_create', 'payments', JSON_OBJECT('payment_id', 4, 'table_id', 8, 'total', 21004, 'mode', 'especes'), TIMESTAMP(CURDATE(), '12:50:00')),
(66, @u_jean, 'payment_create', 'payments', JSON_OBJECT('payment_id', 5, 'table_id', 12, 'total', 30152, 'mode', 'mobile_money', 'remise', 1000), TIMESTAMP(CURDATE(), '13:00:00')),
(67, @u_jean, 'payment_create', 'payments', JSON_OBJECT('payment_id', 8, 'table_id', 7, 'total', 47908, 'mode', 'mobile_money'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '13:30:00')),
(68, @u_jean, 'payment_cancel', 'payments', JSON_OBJECT('payment_id', 13, 'amount', 21240, 'motif', 'Erreur de caisse, remboursement client'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '14:25:00')),
(69, @u_admin, 'user_delete', 'users', JSON_OBJECT('targetUserId', 999, 'login', 'stagiaire'), TIMESTAMP(CURDATE() - INTERVAL 120 DAY, '16:00:00')),
(70, @u_admin, 'specials_replace', 'plats_du_jour', JSON_OBJECT('date', DATE_FORMAT(CURDATE() - INTERVAL 1 DAY, '%Y-%m-%d'), 'count', 3), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '10:40:00')),
(71, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 23, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 170 DAY, '11:10:00')),
(72, @u_admin, 'user_validate', 'users', JSON_OBJECT('targetUserId', 24, 'role', 'serveur', 'statut_compte', 'actif'), TIMESTAMP(CURDATE() - INTERVAL 160 DAY, '11:20:00'));

-- ----------------------------------------------------------------------------
-- Fin du seed. Résumé attendu :
--   24 utilisateurs · 12 tables · 8 catégories · 50 articles
--   42 commandes · 29 paiements · 100+ lignes · journal d’audit complet
-- ----------------------------------------------------------------------------
