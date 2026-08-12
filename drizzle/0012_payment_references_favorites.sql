-- Fluxo de pagamento pós-pedido, comprovativos e favoritos de produtos.
-- Todas as operações são idempotentes para compatibilidade com a base de produção existente.

CREATE TABLE IF NOT EXISTS `productFavorites` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `productId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `productFavorites_id` PRIMARY KEY(`id`),
  CONSTRAINT `productFavorites_user_product_unique` UNIQUE(`userId`, `productId`),
  KEY `productFavorites_userId_idx` (`userId`),
  KEY `productFavorites_productId_idx` (`productId`)
);

--> statement-breakpoint

ALTER TABLE `orders`
  ADD COLUMN IF NOT EXISTS `paymentReference` varchar(12) AFTER `status`,
  ADD COLUMN IF NOT EXISTS `proofFileName` varchar(255) AFTER `proofFileKey`,
  ADD COLUMN IF NOT EXISTS `proofMimeType` varchar(100) AFTER `proofFileName`,
  ADD COLUMN IF NOT EXISTS `proofUploadedAt` timestamp NULL AFTER `proofMimeType`;

--> statement-breakpoint

SET @indexExists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'orders'
    AND INDEX_NAME = 'orders_payment_reference_unique'
);
SET @indexStatement = IF(
  @indexExists = 0,
  'CREATE UNIQUE INDEX `orders_payment_reference_unique` ON `orders` (`paymentReference`)',
  'SELECT 1'
);
PREPARE paymentIndexStatement FROM @indexStatement;
EXECUTE paymentIndexStatement;
DEALLOCATE PREPARE paymentIndexStatement;
