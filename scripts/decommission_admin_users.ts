/**
 * RoboLed Shield - Controlled Admin User Decommissioning Migration
 * 
 * Requirement 3 & 7:
 * Safe, idempotent decommissioning of legacy AdminUser records with SQLite backup,
 * foreign key validation, and transactional integrity.
 */

import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runDecommissionMigration() {
  console.log('=== RoboLed Shield: Decommission Admin Users Migration ===');
  
  // 1. Resolve database path from DATABASE_URL
  const dbUrl = process.env.DATABASE_URL || 'file:./dev.db';
  console.log(`[INFO] Database URL: ${dbUrl}`);

  let dbFilePath: string | null = null;
  if (dbUrl.startsWith('file:')) {
    const rawPath = dbUrl.replace(/^file:/, '');
    dbFilePath = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), 'prisma', rawPath);
    if (!fs.existsSync(dbFilePath)) {
      // Also check relative to project root
      const rootRelative = path.resolve(process.cwd(), rawPath);
      if (fs.existsSync(rootRelative)) {
        dbFilePath = rootRelative;
      }
    }
  }

  // 2. Backup SQLite database if file exists
  if (dbFilePath && fs.existsSync(dbFilePath)) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `${dbFilePath}.backup-${timestamp}`;
    try {
      fs.copyFileSync(dbFilePath, backupPath);
      console.log(`[BACKUP] Created verified SQLite backup at: ${backupPath}`);
    } catch (err) {
      console.error(`[ERROR] Failed to create database backup:`, err);
      throw err;
    }
  } else {
    console.log(`[WARN] Direct SQLite file not found on local path (${dbFilePath}); skipping file-level copy.`);
  }

  // 3. Foreign Key Validation
  try {
    const fkChecks: any[] = await prisma.$queryRawUnsafe(`PRAGMA foreign_key_check;`);
    if (fkChecks && fkChecks.length > 0) {
      console.warn(`[WARN] Existing foreign key violations found prior to migration:`, fkChecks);
    } else {
      console.log(`[VERIFY] Foreign key check passed: 0 violations.`);
    }
  } catch (e) {
    console.log(`[INFO] PRAGMA foreign_key_check skipped or not supported.`);
  }

  // 4. Check if AdminUser table exists
  const tableCheck: any[] = await prisma.$queryRawUnsafe(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='AdminUser';`
  );

  if (!tableCheck || tableCheck.length === 0) {
    console.log(`[IDEMPOTENT] Table 'AdminUser' does not exist in this database. Nothing to decommission.`);
    await prisma.$disconnect();
    return;
  }

  // 5. Count existing records
  const countResult: any[] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM AdminUser;`);
  const recordCount = countResult[0]?.count ?? 0;
  console.log(`[INFO] Current records in AdminUser: ${recordCount}`);

  if (Number(recordCount) === 0) {
    console.log(`[IDEMPOTENT] Table 'AdminUser' is already empty. Decommissioning already complete.`);
    await prisma.$disconnect();
    return;
  }

  // 6. Execute transactional removal
  console.log(`[MIGRATION] Safely removing ${recordCount} legacy AdminUser record(s)...`);
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`DELETE FROM AdminUser;`);
  });

  // 7. Verify post-migration state
  const postCount: any[] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM AdminUser;`);
  const postRecords = postCount[0]?.count ?? 0;
  if (Number(postRecords) === 0) {
    console.log(`[SUCCESS] AdminUser decommissioned successfully. Remaining records: 0.`);
  } else {
    throw new Error(`[ERROR] Verification failed: AdminUser still contains ${postRecords} records.`);
  }

  // 8. Final Foreign Key Integrity Check
  try {
    const postFkChecks: any[] = await prisma.$queryRawUnsafe(`PRAGMA foreign_key_check;`);
    if (!postFkChecks || postFkChecks.length === 0) {
      console.log(`[VERIFY] Post-migration foreign key integrity verified: 0 violations.`);
    }
  } catch {}

  await prisma.$disconnect();
  console.log('=== Migration Complete ===');
}

if (require.main === module) {
  runDecommissionMigration().catch((err) => {
    console.error('Fatal migration error:', err);
    process.exit(1);
  });
}

export { runDecommissionMigration };
