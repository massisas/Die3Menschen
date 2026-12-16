const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, 'tierheim.db')); // __dirname means you can start node.js elsewhere & not make extra dbs

// Harmonized into the same if-not-exists approach

// Events table

db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    event_date  TEXT NOT NULL,
    start_time  TEXT,
    end_time    TEXT,
    description TEXT
  );
`);

// Old Anfragen-table, split into three smaller ones

// Personendaten + Anfragen + Wohnsituationen

db.exec(`
  CREATE TABLE IF NOT EXISTS personendaten (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vorname TEXT NOT NULL, nachname TEXT NOT NULL, altersgruppe TEXT NOT NULL,
    telefon TEXT NOT NULL, email TEXT NOT NULL,
    bundesland TEXT NOT NULL, adresse TEXT, plz TEXT, ort TEXT, beruf TEXT
  );

  CREATE TABLE IF NOT EXISTS anfragen (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personendaten_id INTEGER NOT NULL
      REFERENCES personendaten(id) ON DELETE CASCADE,
    tierart TEXT, tiername TEXT, erwartungen TEXT,
    erstellt_am TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS wohnsituationen (
    anfrage_id INTEGER PRIMARY KEY
      REFERENCES anfragen(id) ON DELETE CASCADE,
    umgebung TEXT NOT NULL, wohnen TEXT NOT NULL, vermieter TEXT, garten TEXT,
    personen INTEGER NOT NULL, kinder INTEGER NOT NULL, alterkinder TEXT,
    vorbesitz TEXT, unterbringung TEXT NOT NULL, alleine TEXT NOT NULL,
    haustiere TEXT NOT NULL, kastriert TEXT NOT NULL, urlaub TEXT
  );
`);

module.exports = db;