-- Migração para adicionar campos de envio à tabela orders
-- Estes campos são necessários para suportar pedidos de produtos físicos

-- Adicionar campo shippingCost (custo de envio em centavos)
ALTER TABLE `orders` ADD COLUMN `shippingCost` INT NOT NULL DEFAULT 0;
--> statement-breakpoint
-- Adicionar campo deliveryDate (data de entrega prevista)
ALTER TABLE `orders` ADD COLUMN `deliveryDate` DATE;
