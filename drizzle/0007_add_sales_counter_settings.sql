-- Migration: Add sales counter settings table
-- Created: 2025-12-24
-- Purpose: Store settings for social proof sales counter

CREATE TABLE IF NOT EXISTS `salesCounterSettings` (
  `id` int AUTO_INCREMENT NOT NULL,
  `baseCount` int NOT NULL DEFAULT 0,
  `isAutomatic` int unsigned NOT NULL DEFAULT 1,
  `displayPeriod` enum('today','week','month','all') NOT NULL DEFAULT 'today',
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);

-- Insert default settings
INSERT INTO `salesCounterSettings` (`baseCount`, `isAutomatic`, `displayPeriod`) 
VALUES (0, 1, 'today');
