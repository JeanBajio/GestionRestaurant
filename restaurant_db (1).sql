-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Hôte : 127.0.0.1
-- Généré le : dim. 15 nov. 2026 à 04:28
-- Version du serveur : 10.4.32-MariaDB
-- Version de PHP : 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `restaurant_db`
--

-- --------------------------------------------------------

--
-- Structure de la table `audit_log`
--

CREATE TABLE `audit_log` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `cible` varchar(150) NOT NULL,
  `detail` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`detail`)),
  `cree_le` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `audit_log`
--

INSERT INTO `audit_log` (`id`, `user_id`, `action`, `cible`, `detail`, `cree_le`) VALUES
(1, 1, 'login_failed', 'users', '{\"login\":\"admin\",\"tentatives_echec\":1}', '2026-11-14 15:25:08'),
(2, 1, 'login_failed', 'users', '{\"login\":\"admin\",\"tentatives_echec\":2}', '2026-11-14 15:25:15'),
(3, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 15:33:16'),
(4, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 15:34:09'),
(5, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 16:08:50'),
(6, 1, 'login_failed', 'users', '{\"login\":\"admin\",\"tentatives_echec\":1}', '2026-11-14 16:30:41'),
(7, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 16:30:50'),
(8, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 16:32:06'),
(9, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 16:39:02'),
(10, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 16:42:25'),
(11, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 16:56:46'),
(12, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 16:56:59'),
(13, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 16:57:44'),
(14, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 16:58:25'),
(15, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 16:58:57'),
(16, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 17:20:09'),
(17, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 17:21:09'),
(18, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 17:21:16'),
(19, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 17:26:24'),
(20, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 17:26:40'),
(21, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 17:32:12'),
(22, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 17:32:21'),
(23, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 17:36:41'),
(24, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 17:36:48'),
(25, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 17:38:15'),
(26, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 17:47:26'),
(27, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 17:48:11'),
(28, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 17:52:17'),
(29, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 18:02:07'),
(30, 3, 'login', 'users', '{\"login\":\"cuisine\",\"success\":true}', '2026-11-14 18:05:29'),
(31, 3, 'login', 'users', '{\"login\":\"cuisine\",\"success\":true}', '2026-11-14 18:06:52'),
(32, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 18:07:08'),
(33, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 18:13:34'),
(34, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 18:21:24'),
(35, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 18:22:28'),
(36, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 18:37:30'),
(37, 1, 'item_availability_update', 'items', '{\"id\":\"1\",\"disponible\":0}', '2026-11-14 18:37:59'),
(38, 1, 'item_availability_update', 'items', '{\"id\":\"1\",\"disponible\":1}', '2026-11-14 18:38:02'),
(39, 1, 'item_image_upload', 'items', '{\"id\":\"1\",\"image\":\"item-1-1794681633210.webp\"}', '2026-11-14 18:40:33'),
(40, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 18:40:43'),
(41, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 18:41:07'),
(42, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 18:44:35'),
(43, 1, 'item_image_upload', 'items', '{\"id\":\"1\",\"image\":\"item-1-1794681904277.webp\"}', '2026-11-14 18:45:04'),
(44, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 18:49:21'),
(45, 1, 'item_image_upload', 'items', '{\"id\":\"1\",\"image\":\"item-1-1794682171885.webp\"}', '2026-11-14 18:49:32'),
(46, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 18:52:39'),
(47, 1, 'item_image_upload', 'items', '{\"id\":\"1\",\"image\":\"item-1-1794682392274.webp\"}', '2026-11-14 18:53:12'),
(48, 1, 'item_image_upload', 'items', '{\"id\":\"2\",\"image\":\"item-2-1794682425951.webp\"}', '2026-11-14 18:53:46'),
(49, 1, 'item_image_upload', 'items', '{\"id\":\"3\",\"image\":\"item-3-1794682466773.webp\"}', '2026-11-14 18:54:26'),
(50, 1, 'item_image_upload', 'items', '{\"id\":\"4\",\"image\":\"item-4-1794682501569.webp\"}', '2026-11-14 18:55:01'),
(51, 1, 'item_image_upload', 'items', '{\"id\":\"5\",\"image\":\"item-5-1794682526823.webp\"}', '2026-11-14 18:55:26'),
(52, 1, 'item_image_upload', 'items', '{\"id\":\"6\",\"image\":\"item-6-1794682561266.webp\"}', '2026-11-14 18:56:01'),
(53, 1, 'item_image_upload', 'items', '{\"id\":\"7\",\"image\":\"item-7-1794682592622.webp\"}', '2026-11-14 18:56:32'),
(54, 1, 'item_image_upload', 'items', '{\"id\":\"8\",\"image\":\"item-8-1794682624671.webp\"}', '2026-11-14 18:57:04'),
(55, 1, 'item_image_upload', 'items', '{\"id\":\"16\",\"image\":\"item-16-1794682672869.webp\"}', '2026-11-14 18:57:52'),
(56, 1, 'item_image_upload', 'items', '{\"id\":\"17\",\"image\":\"item-17-1794682700693.webp\"}', '2026-11-14 18:58:20'),
(57, 1, 'item_image_upload', 'items', '{\"id\":\"9\",\"image\":\"item-9-1794682740306.webp\"}', '2026-11-14 18:59:00'),
(58, 1, 'item_image_upload', 'items', '{\"id\":\"9\",\"image\":\"item-9-1794682762858.webp\"}', '2026-11-14 18:59:22'),
(59, 1, 'item_image_upload', 'items', '{\"id\":\"10\",\"image\":\"item-10-1794682799627.webp\"}', '2026-11-14 18:59:59'),
(60, 1, 'item_image_upload', 'items', '{\"id\":\"11\",\"image\":\"item-11-1794682840796.webp\"}', '2026-11-14 19:00:40'),
(61, 1, 'item_image_upload', 'items', '{\"id\":\"12\",\"image\":\"item-12-1794682868247.webp\"}', '2026-11-14 19:01:08'),
(62, 1, 'item_image_upload', 'items', '{\"id\":\"13\",\"image\":\"item-13-1794682922088.webp\"}', '2026-11-14 19:02:02'),
(63, 1, 'item_image_upload', 'items', '{\"id\":\"14\",\"image\":\"item-14-1794682946973.webp\"}', '2026-11-14 19:02:27'),
(64, 1, 'item_image_upload', 'items', '{\"id\":\"15\",\"image\":\"item-15-1794682971843.webp\"}', '2026-11-14 19:02:51'),
(65, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 19:07:37'),
(66, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 19:40:08'),
(67, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 19:41:25'),
(68, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 20:09:42'),
(69, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 20:09:48'),
(70, 1, 'login', 'users', '{\"login\":\"admin\",\"success\":true}', '2026-11-14 20:39:10'),
(71, 3, 'login', 'users', '{\"login\":\"cuisine\",\"success\":true}', '2026-11-14 20:40:51'),
(72, 2, 'login', 'users', '{\"login\":\"serveur\",\"success\":true}', '2026-11-14 20:45:40');

-- --------------------------------------------------------

--
-- Structure de la table `categories`
--

CREATE TABLE `categories` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(100) NOT NULL,
  `ordre` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `categories`
--

INSERT INTO `categories` (`id`, `nom`, `ordre`) VALUES
(1, 'Entrées', 1),
(2, 'Plats', 2),
(3, 'Boissons', 3),
(4, 'Desserts', 4);

-- --------------------------------------------------------

--
-- Structure de la table `items`
--

CREATE TABLE `items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `categorie_id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(150) NOT NULL,
  `prix` decimal(10,2) NOT NULL,
  `disponible` tinyint(1) NOT NULL DEFAULT 1,
  `image` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `items`
--

INSERT INTO `items` (`id`, `categorie_id`, `nom`, `prix`, `disponible`, `image`, `description`) VALUES
(1, 1, 'Salade César', 6500.00, 1, 'item-1-1794682392274.webp', 'Salade verte, poulet grillé, parmesan, croutons.'),
(2, 1, 'Soupe du jour', 4000.00, 1, 'item-2-1794682425951.webp', 'Soupe maison préparée chaque jour.'),
(3, 1, 'Nuggets de poulet', 5500.00, 1, 'item-3-1794682466773.webp', 'Nuggets croustillants avec sauce.'),
(4, 2, 'Burger classique', 8500.00, 1, 'item-4-1794682501569.webp', 'Pain brioché, boeuf, fromage, laitue et tomate.'),
(5, 2, 'Poulet rôti', 9200.00, 1, 'item-5-1794682526823.webp', 'Poulet rôti avec légumes et frites.'),
(6, 2, 'Pasta carbonara', 9800.00, 1, 'item-6-1794682561266.webp', 'Pâtes à la crème, bacon et parmesan.'),
(7, 2, 'Poisson grillé', 10500.00, 1, 'item-7-1794682592622.webp', 'Poisson du jour servi avec légumes.'),
(8, 2, 'Ravitoto sy henakisoa', 7800.00, 1, 'item-8-1794682624671.webp', 'Ravitoto traditionnel servi avec accompagnement local.'),
(9, 3, 'Eau minérale 50cl', 1500.00, 1, 'item-9-1794682762858.webp', 'Eau gazeuse ou plate.'),
(10, 3, 'Coca-Cola 33cl', 2200.00, 1, 'item-10-1794682799627.webp', 'Boisson gazeuse classique.'),
(11, 3, 'Jus dorange', 2500.00, 1, 'item-11-1794682840796.webp', 'Jus frais pressé.'),
(12, 3, 'Thé glacé', 2000.00, 1, 'item-12-1794682868247.webp', 'Boisson rafraîchissante.'),
(13, 4, 'Brownie au chocolat', 3500.00, 1, 'item-13-1794682922088.webp', 'Dessert gourmand au chocolat.'),
(14, 4, 'Crème brûlée', 4200.00, 1, 'item-14-1794682946973.webp', 'Crème vanillée caramélisée.'),
(15, 4, 'Mousse aux fruits', 3700.00, 1, 'item-15-1794682971843.webp', 'Dessert léger et frais.'),
(16, 2, 'Romazava', 8800.00, 1, 'item-16-1794682672869.webp', 'Spécialité locale riche et parfumée.'),
(17, 2, 'Zebu grillé', 11000.00, 1, 'item-17-1794682700693.webp', 'Viande de zebu grillée servie avec accompagnement local.');

-- --------------------------------------------------------

--
-- Structure de la table `orders`
--

CREATE TABLE `orders` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `table_id` bigint(20) UNSIGNED NOT NULL,
  `serveur_id` bigint(20) UNSIGNED DEFAULT NULL,
  `statut` enum('envoyee','recue','en_preparation','pret','servie','payee','annulee') NOT NULL DEFAULT 'envoyee',
  `remarque` text DEFAULT NULL,
  `motif_annulation` varchar(255) DEFAULT NULL,
  `cree_le` timestamp NOT NULL DEFAULT current_timestamp(),
  `recu_le` datetime DEFAULT NULL,
  `pret_le` datetime DEFAULT NULL,
  `servi_le` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `order_items`
--

CREATE TABLE `order_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `order_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantite` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `prix_unitaire` decimal(10,2) NOT NULL,
  `remarque` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `payments`
--

CREATE TABLE `payments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `table_id` bigint(20) UNSIGNED NOT NULL,
  `caissier_id` bigint(20) UNSIGNED DEFAULT NULL,
  `montant_sous_total` decimal(10,2) NOT NULL DEFAULT 0.00,
  `remise` decimal(10,2) NOT NULL DEFAULT 0.00,
  `taxe` decimal(10,2) NOT NULL DEFAULT 0.00,
  `montant_total` decimal(10,2) NOT NULL DEFAULT 0.00,
  `mode` enum('especes','mobile_money','carte') NOT NULL,
  `statut` enum('valide','annule') NOT NULL DEFAULT 'valide',
  `numero_recu` varchar(50) NOT NULL,
  `paye_le` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `payment_orders`
--

CREATE TABLE `payment_orders` (
  `payment_id` bigint(20) UNSIGNED NOT NULL,
  `order_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `plats_du_jour`
--

CREATE TABLE `plats_du_jour` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `article_id` bigint(20) UNSIGNED NOT NULL,
  `date_jour` date NOT NULL,
  `ordre` tinyint(3) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `plats_du_jour`
--

INSERT INTO `plats_du_jour` (`id`, `article_id`, `date_jour`, `ordre`) VALUES
(1, 16, '2026-11-14', 1),
(2, 17, '2026-11-14', 2);

-- --------------------------------------------------------

--
-- Structure de la table `restaurant_tables`
--

CREATE TABLE `restaurant_tables` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `numero` int(11) NOT NULL,
  `capacite` tinyint(3) UNSIGNED NOT NULL,
  `etat` enum('libre','occupee') NOT NULL DEFAULT 'libre'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `restaurant_tables`
--

INSERT INTO `restaurant_tables` (`id`, `numero`, `capacite`, `etat`) VALUES
(1, 1, 2, 'libre'),
(2, 2, 4, 'libre'),
(3, 3, 2, 'libre'),
(4, 4, 4, 'libre'),
(5, 5, 6, 'libre'),
(6, 6, 2, 'libre'),
(7, 7, 4, 'libre'),
(8, 8, 6, 'libre'),
(9, 9, 2, 'libre'),
(10, 10, 4, 'libre');

-- --------------------------------------------------------

--
-- Structure de la table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(150) NOT NULL,
  `login` varchar(100) NOT NULL,
  `mot_de_passe_hash` varchar(255) NOT NULL,
  `role` enum('admin','serveur','cuisinier','caissier') DEFAULT NULL,
  `role_demande` enum('serveur','cuisinier','caissier') DEFAULT NULL,
  `statut_compte` enum('en_attente','actif','inactif') NOT NULL DEFAULT 'en_attente',
  `tentatives_echec` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `bloque_jusqua` datetime DEFAULT NULL,
  `cree_le` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `users`
--

INSERT INTO `users` (`id`, `nom`, `login`, `mot_de_passe_hash`, `role`, `role_demande`, `statut_compte`, `tentatives_echec`, `bloque_jusqua`, `cree_le`) VALUES
(1, 'Andry Randria', 'admin', '$2b$10$EyVcuiHhw4AgAFURk/8UzejTwXBzq0GldZ5Ri6pGJswIFVpzdidK6', 'admin', NULL, 'actif', 0, NULL, '2026-11-13 13:54:53'),
(2, 'Miora Rakoto', 'serveur', '$2b$10$FUlb4l40ZVT8BXLg5pUGS.ZvDdg7f.F7I7pxSH4.75I.TQOQRNDuu', 'serveur', NULL, 'actif', 0, NULL, '2026-11-14 15:32:29'),
(3, 'Hery Rabe', 'cuisine', '$2b$10$FcCN6Nwk0PMyfvr0HrJ2TeNFSzlGh1Vto4iUm4p7KKHOkZDfa3nl2', 'cuisinier', NULL, 'actif', 0, NULL, '2026-11-14 15:32:29'),
(4, 'Fara Naina', 'caisse', '$2b$10$pcLW8KHIOrW3fJxCa9Nc5eI37YgMablxTHSHeCG6N94e0ZUju0eRa', 'caissier', NULL, 'actif', 0, NULL, '2026-11-14 15:32:29');

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `audit_log`
--
ALTER TABLE `audit_log`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_log_user_id` (`user_id`),
  ADD KEY `idx_audit_log_cree_le` (`cree_le`);

--
-- Index pour la table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_categories_nom` (`nom`);

--
-- Index pour la table `items`
--
ALTER TABLE `items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_items_categorie_id` (`categorie_id`);

--
-- Index pour la table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_orders_statut_table_date` (`statut`,`table_id`,`cree_le`),
  ADD KEY `idx_orders_table_id` (`table_id`),
  ADD KEY `idx_orders_serveur_id` (`serveur_id`);

--
-- Index pour la table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_order_items_order_id` (`order_id`),
  ADD KEY `idx_order_items_item_id` (`item_id`);

--
-- Index pour la table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_payments_numero_recu` (`numero_recu`),
  ADD KEY `idx_payments_paye_le` (`paye_le`),
  ADD KEY `idx_payments_table_id` (`table_id`),
  ADD KEY `idx_payments_caissier_id` (`caissier_id`);

--
-- Index pour la table `payment_orders`
--
ALTER TABLE `payment_orders`
  ADD PRIMARY KEY (`payment_id`,`order_id`),
  ADD KEY `idx_payment_orders_order_id` (`order_id`);

--
-- Index pour la table `plats_du_jour`
--
ALTER TABLE `plats_du_jour`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_plats_du_jour_article_date` (`article_id`,`date_jour`),
  ADD KEY `idx_plats_du_jour_date` (`date_jour`);

--
-- Index pour la table `restaurant_tables`
--
ALTER TABLE `restaurant_tables`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_restaurant_tables_numero` (`numero`);

--
-- Index pour la table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_users_login` (`login`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `audit_log`
--
ALTER TABLE `audit_log`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=73;

--
-- AUTO_INCREMENT pour la table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT pour la table `items`
--
ALTER TABLE `items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT pour la table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `plats_du_jour`
--
ALTER TABLE `plats_du_jour`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `restaurant_tables`
--
ALTER TABLE `restaurant_tables`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT pour la table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `audit_log`
--
ALTER TABLE `audit_log`
  ADD CONSTRAINT `fk_audit_log_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Contraintes pour la table `items`
--
ALTER TABLE `items`
  ADD CONSTRAINT `fk_items_categorie` FOREIGN KEY (`categorie_id`) REFERENCES `categories` (`id`) ON UPDATE CASCADE;

--
-- Contraintes pour la table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_serveur` FOREIGN KEY (`serveur_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_orders_table` FOREIGN KEY (`table_id`) REFERENCES `restaurant_tables` (`id`) ON UPDATE CASCADE;

--
-- Contraintes pour la table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `fk_order_items_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_caissier` FOREIGN KEY (`caissier_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payments_table` FOREIGN KEY (`table_id`) REFERENCES `restaurant_tables` (`id`) ON UPDATE CASCADE;

--
-- Contraintes pour la table `payment_orders`
--
ALTER TABLE `payment_orders`
  ADD CONSTRAINT `fk_payment_orders_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payment_orders_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `plats_du_jour`
--
ALTER TABLE `plats_du_jour`
  ADD CONSTRAINT `fk_plats_du_jour_article` FOREIGN KEY (`article_id`) REFERENCES `items` (`id`) ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
