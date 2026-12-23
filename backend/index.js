const express = require('express');
const cors = require('cors');
require('dotenv').config();

function createApp(db) {
  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
  app.use(express.json());

  // Health Check Endpoint (Vital for AWS Load Balancers & CloudOps monitoring)
  app.get('/health', async (req, res) => {
    const timestamp = new Date().toISOString();
    try {
      await db.query('SELECT 1');
      res.status(200).json({ status: 'UP', database: 'connected', timestamp });
    } catch (err) {
      res.status(503).json({ status: 'DEGRADED', database: 'disconnected', error: err.message });
    }
  });

  // GET: Fetch all college events
  app.get('/api/events', async (req, res) => {
    try {
      const { rows } = await db.query('SELECT * FROM events ORDER BY id DESC');
      res.json(rows);
    } catch (err) {
      console.error('Error fetching events:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // POST: Add a new college event
  app.post('/api/events', async (req, res) => {
    const { title, club_name, date, venue, description } = req.body;

    // Trim, reject blank strings, and enforce lengths matching the PostgreSQL schema
    const required = { title, club_name, date, venue };
    const maxLengths = { title: 150, club_name: 100, date: 50, venue: 100 };
    const cleaned = {};

    for (const [name, value] of Object.entries(required)) {
      if (typeof value !== 'string' || value.trim() === '') {
        return res
          .status(400)
          .json({ error: `Field "${name}" is required and must be a non-empty string` });
      }
      const trimmed = value.trim();
      if (trimmed.length > maxLengths[name]) {
        return res
          .status(400)
          .json({ error: `Field "${name}" must be at most ${maxLengths[name]} characters` });
      }
      cleaned[name] = trimmed;
    }

    const cleanDescription =
      typeof description === 'string' && description.trim() !== '' ? description.trim() : null;

    try {
      const queryText = `
      INSERT INTO events (title, club_name, date, venue, description)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
      const values = [
        cleaned.title,
        cleaned.club_name,
        cleaned.date,
        cleaned.venue,
        cleanDescription,
      ];
      const { rows } = await db.query(queryText, values);
      res.status(201).json(rows[0]);
    } catch (err) {
      console.error('Error adding event:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // DELETE: Remove an outdated college event
  app.delete('/api/events/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Event id must be a positive integer' });
    }

    try {
      const { rows } = await db.query('DELETE FROM events WHERE id = $1 RETURNING *', [id]);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }
      res.status(200).json(rows[0]);
    } catch (err) {
      console.error('Error deleting event:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return app;
}

if (require.main === module) {
  const { pool } = require('./db');
  const app = createApp(pool);
  const PORT = process.env.PORT || 5000;

  const server = app.listen(PORT, () => {
    console.log(`Backend Express server running on port ${PORT}`);
  });

  // Graceful shutdown for EC2/container lifecycle signals
  const shutdown = (signal) => {
    console.log(`${signal} received: closing HTTP server and PostgreSQL pool...`);
    server.close(async () => {
      try {
        await pool.end();
        console.log('PostgreSQL pool closed. Exiting cleanly.');
        process.exit(0);
      } catch (err) {
        console.error('Error while closing PostgreSQL pool:', err);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = { createApp };
