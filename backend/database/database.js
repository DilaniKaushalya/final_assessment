
const Database = require('better-sqlite3');
const path = require('node:path');

const databasePath = path.join(__dirname, 'accesspilot.db');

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

console.log('AccessPilot database connected successfully.');

module.exports = db;
