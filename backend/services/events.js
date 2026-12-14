const router = require('express').Router();
const db = require('../db');

// TODO: Implement the Classic Five (Add / Edit / Delete / Show One / Show All) for EVENTS table

// API returns events as json
servicesApp.get('/', (req, res) => { // path is '/' bc we're already here
  const events = db.prepare(`
    SELECT id, title, event_date, start_time, end_time, description
    FROM events
    WHERE event_date >= date('now')
    ORDER BY event_date, start_time
  `).all();

  res.json(events);
});

module.exports = router;