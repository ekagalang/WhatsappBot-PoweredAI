import { getDatabase, saveDatabase } from "./database";

export interface ChatMessage {
  role: "user" | "model";
  message: string;
  timestamp: number;
}

// Format using by Gemini for conversation history
export interface GeminiMessage {
  role: "user" | "model";
  parts: [{ text: string }];
}

// saveMessage - Save a new message to the history
export function saveMessage(
  jid: string,
  role: "user" | "model",
  message: string
): void {
  const db = getDatabase();
  const timestamp = Math.floor(Date.now() / 1000);

  db.run(
    `INSERT INTO chat_history (jid, role, message, timestamp) VALUES (?, ?, ?, ?)`,
    [jid, role, message, timestamp]
  );

  // save after file insert
  saveDatabase();
}

// Take N last messages, formatted for Gemini API
export function getRecentHistory(
  jid: string,
  limit: number
): GeminiMessage[] {
  const db = getDatabase();

  // Subquery: take N latest messages, then reverse their order to be chronological
  const stmt = db.prepare(`
    SELECT role, message FROM (
      SELECT role, message, timestamp
      FROM chat_history
      WHERE jid = ?
      ORDER BY timestamp DESC
      LIMIT ?
    )
    ORDER BY timestamp ASC
  `);

  stmt.bind([jid, limit]);

  const messages: GeminiMessage[] = [];

  while (stmt.step()) {
    const row = stmt.getAsObject() as { role: string; message: string };
    messages.push({
      role: row.role as "user" | "model",
      parts: [{ text: row.message }],
    });
  }

  stmt.free();
  return messages;
}

// delete all messages for a specific JID (reset conversation)
export function clearHistory(jid: string): void {
  const db = getDatabase();
  db.run(`DELETE FROM chat_history WHERE jid = ?`, [jid]);
  saveDatabase();
  console.log(`🗑️  History cleared for ${jid}`);
}

// count Messages - Count total messages stored (for debugging)
export function getMessageCount(jid: string): number {
  const db = getDatabase();
  const stmt = db.prepare(
    `SELECT COUNT(*) as count FROM chat_history WHERE jid = ?`
  );
  stmt.bind([jid]);
  stmt.step();
  const row = stmt.getAsObject() as { count: number };
  stmt.free();
  return row.count;
}