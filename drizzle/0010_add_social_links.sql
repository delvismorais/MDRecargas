CREATE TABLE IF NOT EXISTS `socialLinks` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `platform` varchar(50) NOT NULL,
  `url` text NOT NULL,
  `order` int DEFAULT 0 NOT NULL,
  `isActive` int DEFAULT 1 NOT NULL,
  `updatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  UNIQUE KEY `platform_unique` (`platform`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
