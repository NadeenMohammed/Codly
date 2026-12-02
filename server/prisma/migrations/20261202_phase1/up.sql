-- Phase 1 Reversible Up Migration (TiDB Cloud MySQL)
ALTER TABLE `Course` ADD COLUMN `tags` JSON NULL;

CREATE TABLE IF NOT EXISTS `PromoBanner` (
  `id` VARCHAR(191) NOT NULL,
  `messageEn` TEXT NOT NULL,
  `messageAr` TEXT NOT NULL,
  `startsAt` DATETIME(3) NOT NULL,
  `endsAt` DATETIME(3) NOT NULL,
  `promoPrice` DOUBLE NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
  `destinationUrl` VARCHAR(191) NULL,
  `isEnabled` BOOLEAN NOT NULL DEFAULT true,
  `isDismissible` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX `PromoBanner_isEnabled_startsAt_endsAt_idx`(`isEnabled`, `startsAt`, `endsAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `PromoBannerDismissal` (
  `id` VARCHAR(191) NOT NULL,
  `bannerId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `dismissedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `PromoBannerDismissal_bannerId_userId_key`(`bannerId`, `userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `PromoBannerDismissal_bannerId_fkey` FOREIGN KEY (`bannerId`) REFERENCES `PromoBanner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `PromoBannerDismissal_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Move Node.js course (cmx4xmu9f000ujn07ouu4xeot) from cloud-devops to web-development
UPDATE `Course`
SET `categoryId` = (SELECT `id` FROM `Category` WHERE `slug` = 'web-development' LIMIT 1)
WHERE `id` = 'cmx4xmu9f000ujn07ouu4xeot';
