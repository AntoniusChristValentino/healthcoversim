// Database setup. Creates the SQLite file and tables from init.sql.
//   node db.js --init   create the database (safe to run repeatedly)
//   node db.js --seed   create it and add demo rows
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DEFAULT_DB_FILE = path.join(__dirname, 'data', 'healthcover.db');

function openDb(file = DEFAULT_DB_FILE) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.exec(fs.readFileSync(path.join(__dirname, 'init.sql'), 'utf8'));
  return db;
}

module.exports = { openDb, DEFAULT_DB_FILE };

if (require.main === module) {
  const db = openDb();
  if (process.argv.includes('--seed')) {
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM quotes').get();
    if (n === 0) db.exec(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));
    else console.log('Table already has data, seed skipped.');
  }
  console.log('Database ready at', DEFAULT_DB_FILE);
  db.close();
}
