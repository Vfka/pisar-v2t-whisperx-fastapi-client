import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

let db: Database | null = null;

export async function getDb() {
  if (db) return db;

  const dbPath = path.join(process.cwd(), 'database.sqlite');
  
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

    await db.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        filename TEXT,
        timestamp INTEGER,
        status TEXT,
        processing_time REAL
      )
    `);

    // Проверяем наличие колонки processing_time для существующих баз
    const tableInfo = await db.all("PRAGMA table_info(tasks)");
    const hasProcessingTime = tableInfo.some((column: any) => column.name === 'processing_time');
    
    if (!hasProcessingTime) {
      await db.exec("ALTER TABLE tasks ADD COLUMN processing_time REAL");
    }

  return db;
}
