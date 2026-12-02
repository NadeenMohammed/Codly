-- Phase 2 Reversible Up Migration: Private 1-to-1 Direct Messaging
CREATE TABLE IF NOT EXISTS `DirectConversation` (
  `id` VARCHAR(191) NOT NULL,
  `instructorId` VARCHAR(191) NOT NULL,
  `studentId` VARCHAR(191) NOT NULL,
  `courseId` VARCHAR(191) NULL,
  `subject` VARCHAR(191) NULL,
  `lastMessageAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `DirectConversation_instructorId_studentId_key`(`instructorId`, `studentId`),
  INDEX `DirectConversation_instructorId_lastMessageAt_idx`(`instructorId`, `lastMessageAt`),
  INDEX `DirectConversation_studentId_lastMessageAt_idx`(`studentId`, `lastMessageAt`),
  PRIMARY KEY (`id`),
  CONSTRAINT `DirectConversation_instructorId_fkey` FOREIGN KEY (`instructorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `DirectConversation_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `DirectConversation_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `DirectMessage` (
  `id` VARCHAR(191) NOT NULL,
  `conversationId` VARCHAR(191) NOT NULL,
  `senderId` VARCHAR(191) NOT NULL,
  `body` TEXT NOT NULL,
  `readAt` DATETIME(3) NULL,
  `attachmentUrl` LONGTEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `DirectMessage_conversationId_createdAt_idx`(`conversationId`, `createdAt`),
  INDEX `DirectMessage_conversationId_readAt_idx`(`conversationId`, `readAt`),
  PRIMARY KEY (`id`),
  CONSTRAINT `DirectMessage_conversationId_fkey` FOREIGN KEY (`conversationId`) REFERENCES `DirectConversation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `DirectMessage_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
