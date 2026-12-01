const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

const db = new Database(path.join(app.getPath('userData'), 'pisi.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS asistentes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    telefono TEXT,
    funcion TEXT,            -- fija / suplente / movil
    activo INTEGER DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS zonas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS asignaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asistente_id INTEGER REFERENCES asistentes(id),
    zona_id INTEGER REFERENCES zonas(id),
    fecha TEXT
  );
  CREATE TABLE IF NOT EXISTS ausencias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asistente_id INTEGER REFERENCES asistentes(id),
    fecha TEXT,
    tipo TEXT,
    comentario TEXT
  );
`);

module.exports = db;