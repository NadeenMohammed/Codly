import 'dotenv/config';
import { DatabaseSync } from 'node:sqlite';
import { createConnection } from 'mysql2/promise';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const sourcePath = resolve(process.env.SQLITE_SOURCE_PATH || 'prisma/dev.db');
const targetUrl = process.env.MYSQL_DATABASE_URL;

if (!targetUrl) {
  throw new Error('MYSQL_DATABASE_URL must be set in server/.env.');
}

if (!existsSync(sourcePath)) {
  throw new Error(`SQLite source database not found: ${sourcePath}`);
}

const parsedTarget = new URL(targetUrl);
if (parsedTarget.protocol !== 'mysql:') {
  throw new Error('MYSQL_DATABASE_URL must use the mysql:// scheme.');
}

const sslAccept = parsedTarget.searchParams.get('sslaccept');
const connection = await createConnection({
  host: parsedTarget.hostname,
  port: Number(parsedTarget.port || 3306),
  user: decodeURIComponent(parsedTarget.username),
  password: decodeURIComponent(parsedTarget.password),
  database: decodeURIComponent(parsedTarget.pathname.replace(/^\/+/, '')),
  ...(sslAccept === 'strict' ? { ssl: { rejectUnauthorized: true } } : {}),
  ...(sslAccept === 'accept_invalid_certs' ? { ssl: { rejectUnauthorized: false } } : {}),
  connectTimeout: 10000,
});
const source = new DatabaseSync(sourcePath, { readOnly: true });

function quoteMySqlIdentifier(identifier) {
  return `\`${identifier.replaceAll('`', '``')}\``;
}

function quoteSqliteIdentifier(identifier) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function normalizeValue(value, columnType) {
  if (/^(DATE|DATETIME|TIMESTAMP)/i.test(columnType)) {
    const dateValue =
      typeof value === 'number' || typeof value === 'bigint'
        ? Number(value)
        : typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)
          ? value
          : null;
    if (dateValue === null) return value;

    const date = new Date(dateValue);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString().replace('T', ' ').replace('Z', '').slice(0, 23);
    }
  }
  return value;
}

try {
  const sourceTables = source
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != '_prisma_migrations' ORDER BY name"
    )
    .all()
    .map(({ name }) => name);

  if (sourceTables.length === 0) {
    throw new Error('The SQLite source contains no application tables.');
  }

  const violations = source.prepare('PRAGMA foreign_key_check').all();
  if (violations.length > 0) {
    throw new Error(`The SQLite source has ${violations.length} foreign-key violations; migration was not started.`);
  }

  const [targetTableRows] = await connection.query(
    "SELECT TABLE_NAME FROM information_schema.tables WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'"
  );
  const targetTables = new Set(targetTableRows.map(({ TABLE_NAME }) => TABLE_NAME));
  const missingTables = sourceTables.filter((table) => !targetTables.has(table));
  const extraTables = [...targetTables].filter((table) => table !== '_prisma_migrations' && !sourceTables.includes(table));

  if (missingTables.length > 0 || extraTables.length > 0) {
    throw new Error(
      `Target schema does not match the SQLite source. Missing: ${missingTables.join(', ') || 'none'}; unexpected: ${extraTables.join(', ') || 'none'}.`
    );
  }

  const columnMetadata = new Map();
  for (const table of sourceTables) {
    const sourceColumns = source
      .prepare(`PRAGMA table_info(${quoteSqliteIdentifier(table)})`)
      .all()
      .map(({ name, type }) => ({ name, type: type || '' }));
    const [targetColumns] = await connection.query(
      'SELECT COLUMN_NAME FROM information_schema.columns WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION',
      [table]
    );
    const targetColumnNames = targetColumns.map(({ COLUMN_NAME }) => COLUMN_NAME);
    const sourceColumnNames = sourceColumns.map(({ name }) => name);

    if (sourceColumnNames.length !== targetColumnNames.length ||
        sourceColumnNames.some((name, index) => name !== targetColumnNames[index])) {
      throw new Error(`Column mismatch in table ${table}; migration was not started.`);
    }

    columnMetadata.set(table, sourceColumns);

    const quotedTable = quoteMySqlIdentifier(table);
    const [rows] = await connection.query(`SELECT COUNT(*) AS rowCount FROM ${quotedTable}`);
    if (Number(rows[0].rowCount) !== 0) {
      throw new Error(`Target table ${table} is not empty; migration was not started.`);
    }
  }

  await connection.query('SET FOREIGN_KEY_CHECKS = 0');
  await connection.beginTransaction();

  try {
    let totalRows = 0;
    for (const table of sourceTables) {
      const columns = columnMetadata.get(table);
      const columnNames = columns.map(({ name }) => name);
      const sourceRows = source
        .prepare(`SELECT * FROM ${quoteSqliteIdentifier(table)}`)
        .all();

      for (let offset = 0; offset < sourceRows.length; offset += 50) {
        const batch = sourceRows.slice(offset, offset + 50);
        const rowPlaceholder = `(${columnNames.map(() => '?').join(', ')})`;
        const placeholders = batch.map(() => rowPlaceholder).join(', ');
        const values = batch.flatMap((row) =>
          columns.map(({ name, type }) => normalizeValue(row[name], type))
        );
        const insert = `INSERT INTO ${quoteMySqlIdentifier(table)} (${columnNames
          .map(quoteMySqlIdentifier)
          .join(', ')}) VALUES ${placeholders}`;
        await connection.execute(insert, values);
      }

      const [targetCountRows] = await connection.query(
        `SELECT COUNT(*) AS rowCount FROM ${quoteMySqlIdentifier(table)}`
      );
      if (Number(targetCountRows[0].rowCount) !== sourceRows.length) {
        throw new Error(`Row count mismatch after migrating table ${table}.`);
      }

      totalRows += sourceRows.length;
      console.log(`Migrated ${table}: ${sourceRows.length} rows`);
    }

    await connection.commit();
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log(`Migration completed: ${sourceTables.length} tables, ${totalRows} rows.`);
  } catch (error) {
    await connection.rollback();
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    throw error;
  }
} finally {
  source.close();
  await connection.end();
}
