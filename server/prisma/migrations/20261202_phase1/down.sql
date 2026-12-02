-- Phase 1 Reversible Down Migration (Rollback)
UPDATE `Course`
SET `categoryId` = (SELECT `id` FROM `Category` WHERE `slug` = 'cloud-devops' LIMIT 1)
WHERE `id` = 'cmx4xmu9f000ujn07ouu4xeot';

DROP TABLE IF EXISTS `PromoBannerDismissal`;
DROP TABLE IF EXISTS `PromoBanner`;
ALTER TABLE `Course` DROP COLUMN `tags`;
