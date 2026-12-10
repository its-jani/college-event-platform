const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'college_events',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// Auto-create table if it doesn't exist
const initDb = async () => {
  const queryText = `
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title VARCHAR(150) NOT NULL,
      club_name VARCHAR(100) NOT NULL,
      date VARCHAR(50) NOT NULL,
      venue VARCHAR(100) NOT NULL,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.query(queryText);
    console.log('Database initialized successfully: "events" table verified.');
  } catch (err) {
    console.warn(
      'Database not reachable yet; "events" table was not verified. Server will keep running:',
      err.message
    );
  }
};

// Never let a cold/unreachable database crash the process on startup
initDb();

module.exports = { pool, initDb };
