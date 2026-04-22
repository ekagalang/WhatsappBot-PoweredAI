import initSqlJs, { Database } from "sql.js";
import fs from "fs";
import path from "path";
import { config } from "../config";

let db: Database | null = null;

// Load or create database from file
export async function initDatabase(): Promise<Database> {
  const dbPath = path.resolve(config.app.dbPath);
  const dbDir = path.dirname(dbPath);

  // makesure folder data/ exists
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const SQL = await initSqlJs();

  // Load from file if it exists, create new one if not
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
    console.log("📂 Database loaded from file");
  } else {
    db = new SQL.Database();
    console.log("🆕 New database created");
  }

  // make sure tables are created
  createTables(db);

  // Auto-save to file every 30 seconds
  // sql.js is in-memory, so it needs to be flushed manually
  setInterval(() => saveDatabase(), 30_000);

  return db;
}

function createTables(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS chat_history (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      jid         TEXT    NOT NULL,
      role        TEXT    NOT NULL CHECK(role IN ('user', 'model')),
      message     TEXT    NOT NULL,
      timestamp   INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  database.run(`
    CREATE INDEX IF NOT EXISTS idx_chat_history_jid 
    ON chat_history(jid, timestamp DESC)
  `);

  console.log("✅ Tables ready");
}

// Flush in-memory DB to file
export function saveDatabase(): void {
  if (!db) return;

  const dbPath = path.resolve(config.app.dbPath);
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

export function getDatabase(): Database {
  if (!db) throw new Error("Database not initialized. Call initDatabase() first.");
  return db;
}