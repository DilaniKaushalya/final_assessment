
const Database = require('better-sqlite3');
const path = require('node:path');
const fs = require('node:fs');

const databasePath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(__dirname, 'accesspilot.db');

// Ensure the database directory exists
fs.mkdirSync(path.dirname(databasePath), {
  recursive: true
});

const db = new Database(databasePath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Add session version to existing user accounts.
const userColumns = db.prepare(
  "PRAGMA table_info(users)"
).all();

const hasSessionVersion = userColumns.some(
  (column) => column.name === "session_version"
);

if (!hasSessionVersion) {
  db.exec(`
    ALTER TABLE users
    ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0
  `);
}

// Create scans table to store accessibility scan results
db.exec(`
  CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    url TEXT NOT NULL,
    page_title TEXT,
    total_violations INTEGER NOT NULL DEFAULT 0,
    high_priority INTEGER NOT NULL DEFAULT 0,
    medium_priority INTEGER NOT NULL DEFAULT 0,
    low_priority INTEGER NOT NULL DEFAULT 0,
    scan_results TEXT NOT NULL,
    previous_scan_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
      REFERENCES users(id) ON DELETE CASCADE,

    FOREIGN KEY (previous_scan_id)
      REFERENCES scans(id) ON DELETE SET NULL
  )
`);

// Make scan history retrieval faster
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_scans_user_id
  ON scans(user_id)
`);

// Store secure password reset tokens
db.exec(`
  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL,
    used_at INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
      REFERENCES users(id) ON DELETE CASCADE
  )
`);

// Make password reset token retrieval faster
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_reset_tokens_user_id
  ON password_reset_tokens(user_id)
`);

console.log('AccessPilot database connected successfully.');

module.exports = db;
