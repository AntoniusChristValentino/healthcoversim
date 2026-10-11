// Express app factory. Takes an open database so tests can use an in-memory one.
const express = require('express');
const cors = require('cors');
const { validateQuoteInput } = require('./validate');
const { calculateQuote } = require('./calc');

const COLS = [
  'customer_name', 'cover_type', 'applicant1_age', 'applicant1_cover_history',
  'applicant2_age', 'applicant2_cover_history', 'hospital_cover', 'extras_cover',
  'payment_frequency', 'annual_discount', 'notes',
];

function parseId(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function createApp(db) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  const getRow = db.prepare('SELECT * FROM quotes WHERE id = ?');
  const withBreakdown = (row) => ({ quote: row, breakdown: calculateQuote(row) });

  // List: each row plus its headline figures
  app.get('/api/quotes', (req, res) => {
    const rows = db.prepare('SELECT * FROM quotes ORDER BY id DESC').all();
    res.json(rows.map((row) => {
      const b = calculateQuote(row);
      return { ...row, monthlyPremium: b.monthlyPremium, yearlyBeforeDiscount: b.yearlyBeforeDiscount,
        yearlyAfterDiscount: b.yearlyAfterDiscount, hasWarnings: b.warnings.length > 0 };
    }));
  });

  // Detail: stored inputs + calculated breakdown (calculated on read, so logic lives in calc.js only)
  app.get('/api/quotes/:id', (req, res) => {
    const id = parseId(req);
    if (!id) return res.status(400).json({ error: 'Quote id must be a positive whole number.' });
    const row = getRow.get(id);
    if (!row) return res.status(404).json({ error: `Quote ${id} not found.` });
    res.json(withBreakdown(row));
  });

  app.post('/api/quotes', (req, res) => {
    const { errors, value } = validateQuoteInput(req.body);
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Validation failed.', errors });
    const info = db.prepare(
      `INSERT INTO quotes (${COLS.join(', ')}) VALUES (${COLS.map((c) => '@' + c).join(', ')})`
    ).run(value);
    res.status(201).json(withBreakdown(getRow.get(info.lastInsertRowid)));
  });

  app.put('/api/quotes/:id', (req, res) => {
    const id = parseId(req);
    if (!id) return res.status(400).json({ error: 'Quote id must be a positive whole number.' });
    if (!getRow.get(id)) return res.status(404).json({ error: `Quote ${id} not found.` });
    const { errors, value } = validateQuoteInput(req.body);
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Validation failed.', errors });
    db.prepare(`UPDATE quotes SET ${COLS.map((c) => `${c} = @${c}`).join(', ')} WHERE id = @id`).run({ ...value, id });
    res.json(withBreakdown(getRow.get(id)));
  });

  app.delete('/api/quotes/:id', (req, res) => {
    const id = parseId(req);
    if (!id) return res.status(400).json({ error: 'Quote id must be a positive whole number.' });
    const info = db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: `Quote ${id} not found.` });
    res.json({ ok: true, deleted: id });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));

  // Error handler: malformed JSON -> 400, anything else -> generic 500 (no stack leaked)
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
      return res.status(400).json({ error: 'Request body is not valid JSON.' });
    }
    if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large.' });
    console.error(err);
    res.status(500).json({ error: 'Unexpected server error.' });
  });

  return app;
}

module.exports = { createApp };
