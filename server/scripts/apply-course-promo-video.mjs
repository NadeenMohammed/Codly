import mysql from 'mysql2/promise';

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

const conn = await mysql.createConnection({ uri: dbUrl, ssl: { rejectUnauthorized: true } });
try {
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Course' AND COLUMN_NAME = 'promoVideoUrl'`
  );
  if (cols.length === 0) {
    await conn.query('ALTER TABLE `Course` ADD COLUMN `promoVideoUrl` LONGTEXT NULL AFTER `thumbnailUrl`');
    console.log('Added Course.promoVideoUrl column');
  } else {
    console.log('Course.promoVideoUrl already exists');
  }
} finally {
  await conn.end();
}
