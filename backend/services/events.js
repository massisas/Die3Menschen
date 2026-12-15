const router = require('express').Router();
const db = require('../db');

// Show All:
router.get('/', (req, res) => {
  try {
    const events = db.prepare(`
      SELECT id, title, event_date, start_time, end_time, description
      FROM events
      WHERE event_date >= date('now')
      ORDER BY event_date DESC, start_time DESC
    `).all();
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Laden' });
  }
});

// Show One
router.get('/:id', (req, res) => {
  try {
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
    if (!event) return res.status(404).json({ error: 'Nicht gefunden' });
    res.json(event);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Laden' });
  }
});

//Add:
router.post('/', (req, res) => {
  try {
    const { title, event_date, start_time, end_time, description } = req.body ?? {};
    if (!title || !event_date) return res.status(400).json({ error: 'Titel und Datum fehlen' });
    const info = db.prepare(`
      INSERT INTO events (title, event_date, start_time, end_time, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(title, event_date, start_time ?? null, end_time ?? null, description ?? null);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Speichern' });
  }
});

//Edit:
router.put('/:id', (req, res) => {
  try {
    const { title, event_date, start_time, end_time, description } = req.body ?? {};
    if (!title || !event_date) return res.status(400).json({ error: 'Titel und Datum fehlen' });
    const info = db.prepare(`
      UPDATE events
      SET title = ?, event_date = ?, start_time = ?, end_time = ?, description = ?
      WHERE id = ?
    `).run(title, event_date, start_time ?? null, end_time ?? null, description ?? null, req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Nicht gefunden' });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Ändern' });
  }
});

//Delete
router.delete('/:id', (req, res) => {
  try {
    const info = db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Nicht gefunden' });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Löschen' });
  }
});

module.exports = router;
