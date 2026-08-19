-- Recuperação de senha por token de uso único.
-- Migração idempotente e não destrutiva: não remove nem altera dados existentes.

CREATE TABLE IF NOT EXISTS `passwordResetTokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `email` varchar(320) NOT NULL,
  `tokenHash` varchar(128) NOT NULL,
  `expiresAt` timestamp NOT NULL,
  `usedAt` timestamp NULL,
  `attempts` int unsigned NOT NULL DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `passwordResetTokens_tokenHash_idx` (`tokenHash`),
  KEY `passwordResetTokens_userId_idx` (`userId`),
  KEY `passwordResetTokens_expiresAt_idx` (`expiresAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
