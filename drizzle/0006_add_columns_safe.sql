-- Safely add missing columns to existing tables
-- Using ALTER TABLE ADD COLUMN IF NOT EXISTS for safety

-- Orders table columns
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `affiliateCode` varchar(50);
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `deliveryAddress` text;
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `shippingCost` int DEFAULT 0 NOT NULL;
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `deliveryDate` date;

-- Products table columns
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `categoryType` enum('digital','physical') DEFAULT 'digital' NOT NULL;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `productSubtype` enum('physical','digital_game','digital_other') DEFAULT 'digital_game' NOT NULL;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `subCategory` varchar(100);
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `shippingCost` int DEFAULT 0 NOT NULL;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `additionalImages` json;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `videoUrl` text;

-- Users table columns
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `points` int DEFAULT 0 NOT NULL;
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `affiliateCode` varchar(50);
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `affiliateBalance` int DEFAULT 0 NOT NULL;
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `avatarUrl` text;
