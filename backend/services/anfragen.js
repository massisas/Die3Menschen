const router = require('express').Router();
const db = require('../db');

// NOTE regarding the structure of the file
// All of the SQL is in the bottom zone here

const PFLICHT = ['vorname','nachname','altersgruppe','telefon','email','bundesland',
  'umgebung','wohnen','unterbringung','alleine','haustiere','kastriert'];
const OPTIONAL = ['tierart','tiername','erwartungen','adresse','plz','ort','beruf',
  'vermieter','garten','alterkinder','vorbesitz','urlaub'];
const ZAHLEN = ['personen','kinder'];

// Reads body & procs failure if it's invalid
function readInput(b) {
  const s = v => (typeof v === 'string' ? v.trim().slice(0, 2000) : '');

  const row = {};
  for (const k of [...PFLICHT, ...OPTIONAL]) row[k] = s(b[k]);
  row.altersgruppe = s(b.alter ?? b.altersgruppe); // das Formularfeld heißt "alter"
  for (const k of ZAHLEN) row[k] = Number.parseInt(b[k], 10);

  const invalid =
    PFLICHT.some(k => !row[k]) ||
    ZAHLEN.some(k => !Number.isInteger(row[k]) || row[k] < 0) ||
    !/^\S+@\S+\.\S+$/.test(row.email);

  return invalid ? null : row;
}

// These are a bit more complex because they have to run operations on 3 tables now

const saveAnfrage = db.transaction(row => {
  const personendaten_id = insertPerson.run(row).lastInsertRowid;
  const anfrage_id = insertAnfrage.run({ ...row, personendaten_id }).lastInsertRowid;
  insertWohnsituation.run({ ...row, anfrage_id });
  return anfrage_id;
});

const editAnfrage = db.transaction((id, row) => {
  const daten = { ...row, id };
  if (updateAnfrage.run(daten).changes === 0) return false;
  updatePerson.run(daten);
  updateWohnsituation.run(daten);
  return true;
});

// Bei Abkackungen, proc error messages:

const notFound = res => res.status(404).json({ error: 'Anfrage nicht gefunden' });
const invalidInput = res => res.status(400).json({ error: 'Ungültige Eingabe' });

// Routen are all relative to the router here

const serverError = (res, err) => {
  console.error(err); // Details nur ins Server-Log, nicht an den Client
  res.status(500).json({ error: 'Interner Serverfehler' });
};

// Show all
router.get('/', (req, res) => {
  try {
    res.json(selectAll.all());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Laden' });
  }
});

// Show one
router.get('/:id', (req, res) => {
  try {
    const anfrage = selectOne.get(req.params.id);
    if (!anfrage) return notFound(res);
    res.json(anfrage);
  } catch (err) {
        console.error(err);
    res.status(500).json({ error: 'Fehler beim Laden' });
  }
});

// Add
router.post('/', (req, res) => {
  try {
    const b = req.body ?? {};
    const row = readInput(b);
    if (!row || b.einverstaendnis !== true) return invalidInput(res);

    const id = saveAnfrage(row);
    res.status(201).json({ ok: true, id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Speichern' });
  }
});

// Edit
router.put('/:id', (req, res) => {
  try {
    const row = readInput(req.body ?? {});
    if (!row) return invalidInput(res);

    if (!editAnfrage(req.params.id, row)) return notFound(res);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Ändern' });
  }
});

// Delete
router.delete('/:id', (req, res) => {
  try {
    if (deletePerson.run(req.params.id).changes === 0) return notFound(res);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Fehler beim Löschen' });
  }
});

// =======================================================================================              


// SQL stuff ;; if we DO make .daos then this is the exported zone

// Our insert, split up from El Mucho

const insertPerson = db.prepare(`
  INSERT INTO personendaten
    (vorname, nachname, altersgruppe, telefon, email, bundesland, adresse, plz, ort, beruf)
  VALUES
    (@vorname, @nachname, @altersgruppe, @telefon, @email, @bundesland, @adresse, @plz, @ort, @beruf)
`);

const insertAnfrage = db.prepare(`
  INSERT INTO anfragen (personendaten_id, tierart, tiername, erwartungen)
  VALUES (@personendaten_id, @tierart, @tiername, @erwartungen)
`);

const insertWohnsituation = db.prepare(`
  INSERT INTO wohnsituationen
    (anfrage_id, umgebung, wohnen, vermieter, garten, personen, kinder, alterkinder,
     vorbesitz, unterbringung, alleine, haustiere, kastriert, urlaub)
  VALUES
    (@anfrage_id, @umgebung, @wohnen, @vermieter, @garten, @personen, @kinder, @alterkinder,
     @vorbesitz, @unterbringung, @alleine, @haustiere, @kastriert, @urlaub)
`);

// Our selects

// The order is important!!! a.* has to be last or it grabs the wrong ID here
const SELECT_ANFRAGEN = `
  SELECT p.*, w.*, a.*
  FROM anfragen a
  JOIN personendaten p ON p.id = a.personendaten_id
  JOIN wohnsituationen w ON w.anfrage_id = a.id
`;

const selectAll = db.prepare(`${SELECT_ANFRAGEN} ORDER BY a.erstellt_am DESC, a.id DESC`);
const selectOne = db.prepare(`${SELECT_ANFRAGEN} WHERE a.id = ?`);

const updatePerson = db.prepare(`
  UPDATE personendaten SET
    vorname = @vorname, nachname = @nachname, altersgruppe = @altersgruppe,
    telefon = @telefon, email = @email, bundesland = @bundesland,
    adresse = @adresse, plz = @plz, ort = @ort, beruf = @beruf
  WHERE id = (SELECT personendaten_id FROM anfragen WHERE id = @id)
`);

const updateAnfrage = db.prepare(`
  UPDATE anfragen SET
    tierart = @tierart, tiername = @tiername, erwartungen = @erwartungen
  WHERE id = @id
`);

const updateWohnsituation = db.prepare(`
  UPDATE wohnsituationen SET
    umgebung = @umgebung, wohnen = @wohnen, vermieter = @vermieter, garten = @garten,
    personen = @personen, kinder = @kinder, alterkinder = @alterkinder,
    vorbesitz = @vorbesitz, unterbringung = @unterbringung, alleine = @alleine,
    haustiere = @haustiere, kastriert = @kastriert, urlaub = @urlaub
  WHERE anfrage_id = @id
`);

// If you kill the personendaten, it procs the delete cascade
const deletePerson = db.prepare(`
  DELETE FROM personendaten
  WHERE id = (SELECT personendaten_id FROM anfragen WHERE id = ?)
`);

// =======================================================================================  

// END OF .dao type stuff

module.exports = router;