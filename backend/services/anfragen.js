const router = require('express').Router();
const db = require('../db');

// TODO: Implement the Classic Five (Add / Edit / Delete / Show One / Show All) for ANFRAGEN tables
    // Split ANFRAGEN into Anfrage / Adresse (pers. info)

const PFLICHT = ['vorname','nachname','altersgruppe','telefon','email','bundesland',
  'umgebung','wohnen','unterbringung','alleine','haustiere','kastriert'];
const OPTIONAL = ['tierart','tiername','erwartungen','adresse','plz','ort','beruf',
  'vermieter','garten','alterkinder','vorbesitz','urlaub'];
const ZAHLEN = ['personen','kinder'];
const SPALTEN = [...PFLICHT, ...OPTIONAL, ...ZAHLEN];

const insertAnfrage = db.prepare(
  `INSERT INTO anfragen (${SPALTEN.join(',')})
   VALUES (${SPALTEN.map(s => '@' + s).join(',')})`
);

servicesApp.post('/', (req, res) => { // route is just / bc we're already here
  const b = req.body ?? {};
  const s = v => (typeof v === 'string' ? v.trim().slice(0, 2000) : '');

  const row = {};
  for (const k of [...PFLICHT, ...OPTIONAL]) row[k] = s(b[k]);
  row.altersgruppe = s(b.alter);   // das Formularfeld heißt "alter"
  for (const k of ZAHLEN) row[k] = Number.parseInt(b[k], 10);

  if (PFLICHT.some(k => !row[k]) ||
      ZAHLEN.some(k => !Number.isInteger(row[k]) || row[k] < 0) ||
      !/^\S+@\S+\.\S+$/.test(row.email) ||
      b.einverstaendnis !== true) {
    return res.status(400).json({ error: 'Ungültige Eingabe' });
  }

  insertAnfrage.run(row);
  res.status(201).json({ ok: true });
});

module.exports = router;