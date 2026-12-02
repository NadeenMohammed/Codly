import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const backupDir = path.join(process.cwd(), 'server', 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outPath = path.join(backupDir, `tidb-backup-${stamp}.json`);

  const tables = [
    'user', 'userProfile', 'instructorProfile', 'notificationPreference', 'refreshToken',
    'category', 'course', 'courseSection', 'lesson', 'lessonResource', 'lessonProgress',
    'lessonNote', 'lessonBookmark', 'quiz', 'quizQuestion', 'quizOption', 'quizAttempt',
    'quizAnswer', 'assignment', 'submission', 'grade', 'liveSession', 'attendance',
    'review', 'enrollment', 'certificate', 'notification', 'order', 'orderItem',
    'payment', 'subscription', 'coupon', 'blogPost', 'auditLog', 'parentStudent',
    'supportTicket', 'supportMessage', 'platformSettings', 'crmLead', 'discussion', 'discussionReply',
  ];

  const snapshot = {};
  const counts = {};
  for (const model of tables) {
    if (prisma[model]) {
      const rows = await prisma[model].findMany();
      snapshot[model] = rows;
      counts[model] = rows.length;
    }
  }

  const payload = {
    createdAt: new Date().toISOString(),
    database: 'TiDB Cloud MySQL',
    counts,
    data: snapshot,
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');

  // Verify backup file is readable, valid JSON, and matches live counts
  const parsed = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  for (const [k, v] of Object.entries(counts)) {
    if (!Array.isArray(parsed.data[k]) || parsed.data[k].length !== v) {
      throw new Error(`Backup verification failed for table ${k}`);
    }
  }

  const stats = fs.statSync(outPath);
  console.log(JSON.stringify({ verified: true, path: outPath, bytes: stats.size, counts }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
