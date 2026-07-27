-- ============================================================
-- MIGRAÇÃO 0011 — Tabela productVariants (Produtos Dinâmicos)
-- ============================================================
-- Cria a tabela de variantes de produtos para suportar o
-- sistema de produtos dinâmicos (ex: Free Fire 100/310/520 Diamantes).
-- Execute este script no banco de dados de produção ANTES do deploy.
-- ============================================================

CREATE TABLE IF NOT EXISTS `productVariants` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `productId` int NOT NULL,
  `name` varchar(200) NOT NULL,
  `sku` varchar(100) DEFAULT NULL,
  `price` int NOT NULL,
  `originalPrice` int DEFAULT NULL,
  `description` text DEFAULT NULL,
  `isActive` int unsigned NOT NULL DEFAULT 1,
  `sortOrder` int NOT NULL DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `pv_productId_idx` (`productId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
