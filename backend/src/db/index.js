const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, '../../taskflow.db');

// Ensure the parent directory exists (important for Azure /home/data/)
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db;

// sql.js is async to initialise but synchronous for queries
async function init() {
  const SQL = await initSqlJs();

  // Load existing file or create new database
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON;');

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      color TEXT DEFAULT '#6366f1',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'todo',
      priority TEXT DEFAULT 'medium',
      due_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  saveDb();
  console.log('✅ Database initialised at:', dbPath);
  return db;
}

// Persist the in-memory SQLite to disk after every write
function saveDb() {
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

// ─── Helper wrappers that mimic better-sqlite3's synchronous API ─────────────

/** Run a write statement (INSERT/UPDATE/DELETE). Returns { lastInsertRowid, changes } */
function run(sql, params = []) {
  db.run(sql, params);
  const meta = db.exec('SELECT last_insert_rowid() as id, changes() as ch');
  const row = meta[0]?.values[0] || [0, 0];
  saveDb();
  return { lastInsertRowid: row[0], changes: row[1] };
}

/** Fetch the first matching row as a plain object, or undefined */
function get(sql, params = []) {
  const result = db.exec(sql, params);
  if (!result[0]) return undefined;
  const { columns, values } = result[0];
  if (!values[0]) return undefined;
  return Object.fromEntries(columns.map((col, i) => [col, values[0][i]]));
}

/** Fetch all matching rows as an array of plain objects */
function all(sql, params = []) {
  const result = db.exec(sql, params);
  if (!result[0]) return [];
  const { columns, values } = result[0];
  return values.map((row) => Object.fromEntries(columns.map((col, i) => [col, row[i]])));
}

module.exports = { init, run, get, all };
