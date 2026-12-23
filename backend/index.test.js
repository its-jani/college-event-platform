const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('./index');

async function withServer(db, fn) {
  const server = createApp(db).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const jsonHeaders = { 'Content-Type': 'application/json' };

test('GET /health reports UP when the database responds', async () => {
  await withServer({ query: async () => ({ rows: [] }) }, async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'UP');
    assert.equal(body.database, 'connected');
  });
});

test('GET /health reports 503 when the database is unreachable', async () => {
  const db = {
    query: async () => {
      throw new Error('connection refused');
    },
  };

  await withServer(db, async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.status, 'DEGRADED');
    assert.equal(body.error, 'connection refused');
  });
});

test('POST /api/events rejects blank or overlong fields before querying', async () => {
  let queries = 0;
  const db = {
    query: async () => {
      queries += 1;
      return { rows: [] };
    },
  };

  await withServer(db, async (base) => {
    const blank = await fetch(`${base}/api/events`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ title: '  ', club_name: 'Coding Club', date: 'Nov 10', venue: 'Lab 1' }),
    });
    assert.equal(blank.status, 400);
    assert.match((await blank.json()).error, /title/);

    const overlong = await fetch(`${base}/api/events`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({
        title: 'x'.repeat(151),
        club_name: 'Coding Club',
        date: 'Nov 10',
        venue: 'Lab 1',
      }),
    });
    assert.equal(overlong.status, 400);
    assert.match((await overlong.json()).error, /150/);
  });

  assert.equal(queries, 0);
});

test('POST /api/events trims valid input and stores missing description as null', async () => {
  const queries = [];
  const db = {
    query: async (text, values) => {
      queries.push({ text, values });
      return { rows: [{ id: 1 }] };
    },
  };

  await withServer(db, async (base) => {
    const res = await fetch(`${base}/api/events`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({
        title: ' Hackathon ',
        club_name: ' Coding Club ',
        date: ' Nov 10 ',
        venue: ' Lab 1 ',
      }),
    });
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), { id: 1 });
  });

  assert.equal(queries.length, 1);
  assert.deepEqual(queries[0].values, ['Hackathon', 'Coding Club', 'Nov 10', 'Lab 1', null]);
});

test('GET /api/events returns 500 when the query fails', async () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    const db = {
      query: async () => {
        throw new Error('db offline');
      },
    };
    await withServer(db, async (base) => {
      const res = await fetch(`${base}/api/events`);
      assert.equal(res.status, 500);
      assert.deepEqual(await res.json(), { error: 'Internal Server Error' });
    });
  } finally {
    console.error = originalError;
  }
});

test('DELETE /api/events/:id validates the id and handles missing events', async () => {
  const db = { query: async () => ({ rows: [] }) };

  await withServer(db, async (base) => {
    const invalid = await fetch(`${base}/api/events/abc`, { method: 'DELETE' });
    assert.equal(invalid.status, 400);
    assert.match((await invalid.json()).error, /positive integer/);

    const missing = await fetch(`${base}/api/events/42`, { method: 'DELETE' });
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error, 'Event not found');
  });
});
