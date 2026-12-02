import { createRequire } from 'module';
import path from 'path';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const colRows = await prisma.$queryRawUnsafe(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Course' AND COLUMN_NAME = 'tags'`
  );
  if (Number(colRows[0]?.cnt ?? 0) === 0) {
    await prisma.$executeRawUnsafe(`ALTER TABLE \`Course\` ADD COLUMN \`tags\` JSON NULL`);
    console.log('Added Course.tags');
  }

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`PromoBanner\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`messageEn\` TEXT NOT NULL,
      \`messageAr\` TEXT NOT NULL,
      \`startsAt\` DATETIME(3) NOT NULL,
      \`endsAt\` DATETIME(3) NOT NULL,
      \`promoPrice\` DOUBLE NULL,
      \`currency\` VARCHAR(191) NOT NULL DEFAULT 'USD',
      \`destinationUrl\` VARCHAR(191) NULL,
      \`isEnabled\` BOOLEAN NOT NULL DEFAULT true,
      \`isDismissible\` BOOLEAN NOT NULL DEFAULT true,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX \`PromoBanner_isEnabled_startsAt_endsAt_idx\`(\`isEnabled\`, \`startsAt\`, \`endsAt\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`PromoBannerDismissal\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`bannerId\` VARCHAR(191) NOT NULL,
      \`userId\` VARCHAR(191) NOT NULL,
      \`dismissedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`PromoBannerDismissal_bannerId_userId_key\`(\`bannerId\`, \`userId\`),
      PRIMARY KEY (\`id\`),
      CONSTRAINT \`PromoBannerDismissal_bannerId_fkey\` FOREIGN KEY (\`bannerId\`) REFERENCES \`PromoBanner\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT \`PromoBannerDismissal_userId_fkey\` FOREIGN KEY (\`userId\`) REFERENCES \`User\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  const webCat = await prisma.category.findUnique({ where: { slug: 'web-development' } });
  const nodeCourse = await prisma.course.findUnique({
    where: { id: 'cmx4xmu9f000ujn07ouu4xeot' },
    include: { category: true },
  });

  if (webCat && nodeCourse && nodeCourse.categoryId !== webCat.id) {
    await prisma.course.update({
      where: { id: nodeCourse.id },
      data: { categoryId: webCat.id },
    });
    console.log(`Moved Node.js (${nodeCourse.id}) from ${nodeCourse.category.slug} -> ${webCat.slug}`);
  } else {
    console.log('Node.js course already in web-development or not found.');
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
