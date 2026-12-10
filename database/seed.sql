USE restaurant_db;

-- Compte admin de démonstration.
-- Mot de passe : admin1234 — à changer impérativement en production.
INSERT INTO users (nom, login, mot_de_passe_hash, role, statut_compte, tentatives_echec, bloque_jusqua, cree_le)
VALUES (
  'Administrateur',
  'admin',
  '$2b$10$J7BBx3xMruYwMzuFnfTJOuHnjB1VBpL0Dk0uE9fkAEuyDNJBjcr7m',
  'admin',
  'actif',
  0,
  NULL,
  NOW()
);

-- Tables
INSERT INTO restaurant_tables (numero, capacite, etat) VALUES
(1, 2, 'libre'),
(2, 4, 'libre'),
(3, 2, 'libre'),
(4, 4, 'libre'),
(5, 6, 'libre'),
(6, 2, 'libre'),
(7, 4, 'libre'),
(8, 6, 'libre'),
(9, 2, 'libre'),
(10, 4, 'libre');

-- Catégories
INSERT INTO categories (nom, ordre) VALUES
('Entrées', 1),
('Plats', 2),
('Boissons', 3),
('Desserts', 4);

-- Articles
INSERT INTO items (categorie_id, nom, prix, disponible, image, description) VALUES
(1, 'Salade César', 6500.00, 1, 'salade-cesar.webp', 'Salade verte, poulet grillé, parmesan, croutons.'),
(1, 'Soupe du jour', 4000.00, 1, 'soupe-du-jour.webp', 'Soupe maison préparée chaque jour.'),
(1, 'Nuggets de poulet', 5500.00, 1, 'nuggets-poulet.webp', 'Nuggets croustillants avec sauce.'),
(2, 'Burger classique', 8500.00, 1, 'burger-classique.webp', 'Pain brioché, boeuf, fromage, laitue et tomate.'),
(2, 'Poulet rôti', 9200.00, 1, 'poulet-roti.webp', 'Poulet rôti avec légumes et frites.'),
(2, 'Pasta carbonara', 9800.00, 1, 'pasta-carbonara.webp', 'Pâtes à la crème, bacon et parmesan.'),
(2, 'Poisson grillé', 10500.00, 1, 'poisson-grille.webp', 'Poisson du jour servi avec légumes.'),
(2, 'Ravitoto sy henakisoa', 7800.00, 1, 'ravitoto-sy-henakisoa.webp', 'Ravitoto traditionnel servi avec accompagnement local.'),
(3, 'Eau minérale 50cl', 1500.00, 1, 'eau-minerale.webp', 'Eau gazeuse ou plate.'),
(3, 'Coca-Cola 33cl', 2200.00, 1, 'coca-cola.webp', 'Boisson gazeuse classique.'),
(3, 'Jus d’orange', 2500.00, 1, 'jus-d-orange.webp', 'Jus frais pressé.'),
(3, 'Thé glacé', 2000.00, 1, 'the-glace.webp', 'Boisson rafraîchissante.'),
(4, 'Brownie au chocolat', 3500.00, 1, 'brownie-au-chocolat.webp', 'Dessert gourmand au chocolat.'),
(4, 'Crème brûlée', 4200.00, 1, 'creme-brulee.webp', 'Crème vanillée caramélisée.'),
(4, 'Mousse aux fruits', 3700.00, 1, 'mousse-aux-fruits.webp', 'Dessert léger et frais.'),
(2, 'Romazava', 8800.00, 1, 'romazava.webp', 'Spécialité locale riche et parfumée.'),
(2, 'Zebu grillé', 11000.00, 1, 'zebu-grille.webp', 'Viande de zebu grillée servie avec accompagnement local.');

-- Plats du jour
INSERT INTO plats_du_jour (article_id, date_jour, ordre) VALUES
((SELECT id FROM items WHERE nom = 'Romazava' LIMIT 1), CURDATE(), 1),
((SELECT id FROM items WHERE nom = 'Zebu grillé' LIMIT 1), CURDATE(), 2);
