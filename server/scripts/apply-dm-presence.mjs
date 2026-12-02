import mysql from 'mysql2/promise';

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

const conn = await mysql.createConnection({ uri: dbUrl, ssl: { rejectUnauthorized: true } });
try {
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'User' AND COLUMN_NAME = 'lastSeenAt'`
  );
  if (cols.length === 0) {
    await conn.query('ALTER TABLE `User` ADD COLUMN `lastSeenAt` DATETIME(3) NULL AFTER `lastLoginAt`');
    console.log('Added User.lastSeenAt column');
  } else {
    console.log('User.lastSeenAt already exists');
  }
} finally {
  await conn.end();
}
