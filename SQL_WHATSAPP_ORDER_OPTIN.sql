-- MD Recargas: consentimento explícito para notificações transacionais por WhatsApp.
-- Executar uma única vez na base MySQL/TiDB antes de publicar o código que usa esta coluna.
ALTER TABLE `orders`
  ADD COLUMN `whatsappOptIn` TINYINT UNSIGNED NOT NULL DEFAULT 0
  AFTER `customerPhone`;
