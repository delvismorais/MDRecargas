-- Migração para adicionar campos de produtos físicos à tabela products
-- Esta migração adiciona suporte para produtos físicos, imagens adicionais e vídeos

-- Adicionar campo categoryType (tipo de categoria: digital ou físico)
ALTER TABLE `products` ADD COLUMN `categoryType` ENUM('digital', 'physical') NOT NULL DEFAULT 'digital';
--> statement-breakpoint
-- Adicionar campo productSubtype (subtipo do produto)
ALTER TABLE `products` ADD COLUMN `productSubtype` ENUM('physical', 'digital_game', 'digital_other') NOT NULL DEFAULT 'digital_game';
--> statement-breakpoint
-- Adicionar campo subCategory (subcategoria opcional)
ALTER TABLE `products` ADD COLUMN `subCategory` VARCHAR(100);
--> statement-breakpoint
-- Adicionar campo shippingCost (custo de envio em centavos)
ALTER TABLE `products` ADD COLUMN `shippingCost` INT NOT NULL DEFAULT 0;
--> statement-breakpoint
-- Adicionar campo additionalImages (JSON array de URLs de imagens adicionais)
ALTER TABLE `products` ADD COLUMN `additionalImages` JSON;
--> statement-breakpoint
-- Adicionar campo videoUrl (URL do vídeo do produto)
ALTER TABLE `products` ADD COLUMN `videoUrl` TEXT;
