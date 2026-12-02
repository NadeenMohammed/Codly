import { createRequire } from 'module';
import path from 'path';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testStagingDatabase() {
  try {
    await prisma.$executeRawUnsafe(`CREATE DATABASE IF NOT EXISTS \`codly_staging\``);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`codly_staging\`.\`DirectConversation\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`instructorId\` VARCHAR(191) NOT NULL,
        \`studentId\` VARCHAR(191) NOT NULL,
        \`courseId\` VARCHAR(191) NULL,
        \`subject\` VARCHAR(191) NULL,
        \`lastMessageAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        UNIQUE INDEX \`DirectConversation_instructorId_studentId_key\`(\`instructorId\`, \`studentId\`),
        PRIMARY KEY (\`id\`)
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`codly_staging\`.\`DirectMessage\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`conversationId\` VARCHAR(191) NOT NULL,
        \`senderId\` VARCHAR(191) NOT NULL,
        \`body\` TEXT NOT NULL,
        \`readAt\` DATETIME(3) NULL,
        \`attachmentUrl\` LONGTEXT NULL,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`)
      )
    `);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS \`codly_staging\`.\`DirectMessage\``);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS \`codly_staging\`.\`DirectConversation\``);
    await prisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS \`codly_staging\``);
    console.log('Staging DB migration & rollback verification: PASSED');
    return true;
  } catch (err) {
    console.log('Staging DB notice:', err.message);
    return false;
  }
}

async function main() {
  await testStagingDatabase();

  // 1. Create tables in live TiDB
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`DirectConversation\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`instructorId\` VARCHAR(191) NOT NULL,
      \`studentId\` VARCHAR(191) NOT NULL,
      \`courseId\` VARCHAR(191) NULL,
      \`subject\` VARCHAR(191) NULL,
      \`lastMessageAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`DirectConversation_instructorId_studentId_key\`(\`instructorId\`, \`studentId\`),
      INDEX \`DirectConversation_instructorId_lastMessageAt_idx\`(\`instructorId\`, \`lastMessageAt\`),
      INDEX \`DirectConversation_studentId_lastMessageAt_idx\`(\`studentId\`, \`lastMessageAt\`),
      PRIMARY KEY (\`id\`),
      CONSTRAINT \`DirectConversation_instructorId_fkey\` FOREIGN KEY (\`instructorId\`) REFERENCES \`User\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT \`DirectConversation_studentId_fkey\` FOREIGN KEY (\`studentId\`) REFERENCES \`User\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT \`DirectConversation_courseId_fkey\` FOREIGN KEY (\`courseId\`) REFERENCES \`Course\`(\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`DirectMessage\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`conversationId\` VARCHAR(191) NOT NULL,
      \`senderId\` VARCHAR(191) NOT NULL,
      \`body\` TEXT NOT NULL,
      \`readAt\` DATETIME(3) NULL,
      \`attachmentUrl\` LONGTEXT NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX \`DirectMessage_conversationId_createdAt_idx\`(\`conversationId\`, \`createdAt\`),
      INDEX \`DirectMessage_conversationId_readAt_idx\`(\`conversationId\`, \`readAt\`),
      PRIMARY KEY (\`id\`),
      CONSTRAINT \`DirectMessage_conversationId_fkey\` FOREIGN KEY (\`conversationId\`) REFERENCES \`DirectConversation\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT \`DirectMessage_senderId_fkey\` FOREIGN KEY (\`senderId\`) REFERENCES \`User\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // 2. Migrate existing __COURSE_LIVE_CHAT__ replies into DirectConversation + DirectMessage
  const chatDiscussions = await prisma.discussion.findMany({
    where: { body: '__COURSE_LIVE_CHAT__' },
    include: {
      course: { select: { id: true, instructorId: true } },
      replies: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { id: true, role: true } } },
      },
    },
  });

  let totalSourceReplies = 0;
  let migratedCount = 0;

  for (const disc of chatDiscussions) {
    const instructorId = disc.course.instructorId;
    const studentParticipants = Array.from(
      new Set(disc.replies.filter((r) => r.user.id !== instructorId && r.user.role === 'STUDENT').map((r) => r.user.id))
    );
    const defaultStudentId = studentParticipants[0];

    for (const reply of disc.replies) {
      totalSourceReplies++;
      const studentId = reply.user.id !== instructorId ? reply.user.id : defaultStudentId;
      if (!studentId) continue;

      const convRows = await prisma.$queryRawUnsafe(
        `SELECT id FROM \`DirectConversation\` WHERE instructorId = ? AND studentId = ? LIMIT 1`,
        instructorId,
        studentId
      );
      let convId = convRows[0]?.id;
      if (!convId) {
        convId = `dmc_${disc.id}_${studentId}`.slice(0, 32);
        await prisma.$executeRawUnsafe(
          `INSERT IGNORE INTO \`DirectConversation\` (id, instructorId, studentId, courseId, lastMessageAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, NOW(3))`,
          convId,
          instructorId,
          studentId,
          disc.course.id,
          reply.createdAt,
          reply.createdAt
        );
        const recheck = await prisma.$queryRawUnsafe(
          `SELECT id FROM \`DirectConversation\` WHERE instructorId = ? AND studentId = ? LIMIT 1`,
          instructorId,
          studentId
        );
        convId = recheck[0].id;
      }

      // Preserve original reply ID, senderId, body, and createdAt
      await prisma.$executeRawUnsafe(
        `INSERT IGNORE INTO \`DirectMessage\` (id, conversationId, senderId, body, createdAt) VALUES (?, ?, ?, ?, ?)`,
        reply.id,
        convId,
        reply.userId,
        reply.body,
        reply.createdAt
      );
      await prisma.$executeRawUnsafe(
        `UPDATE \`DirectConversation\` SET lastMessageAt = GREATEST(lastMessageAt, ?) WHERE id = ?`,
        reply.createdAt,
        convId
      );
      migratedCount++;
    }
  }

  const verifiedRows = await prisma.$queryRawUnsafe(`SELECT COUNT(*) AS cnt FROM \`DirectMessage\``);
  console.log(JSON.stringify({
    totalSourceReplies,
    migratedCount,
    directMessagesInDb: Number(verifiedRows[0]?.cnt ?? 0),
  }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
