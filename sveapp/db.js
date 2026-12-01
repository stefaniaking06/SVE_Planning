// ===== BASE DE DATOS (SQLite) =====
// Se ejecuta en el proceso principal de Electron (main.js).
// Usa el SQLite que ya viene integrado en Electron (node:sqlite), sin instalar nada extra.
// El archivo se guarda en la carpeta de datos de la app: %APPDATA%/sveapp/sve.db

const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const crypto = require('crypto');
const { app } = require('electron');

const rutaBD = path.join(app.getPath('userData'), 'sve.db');
const db = new DatabaseSync(rutaBD);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS coordinadores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    creado TEXT DEFAULT (datetime('now', 'localtime'))
  );

  -- Teachers y Teacher Aides
  CREATE TABLE IF NOT EXISTS personal (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    tipo TEXT NOT NULL CHECK (tipo IN ('teacher', 'asistente')),
    telefono TEXT,
    activo INTEGER NOT NULL DEFAULT 1
  );

  -- Asistencia diaria de cada persona
  CREATE TABLE IF NOT EXISTS asistencias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha TEXT NOT NULL,
    persona_id INTEGER NOT NULL REFERENCES personal(id),
    estado TEXT CHECK (estado IN ('presente', 'ausente')),
    hora TEXT,
    justificacion TEXT,
    observaciones TEXT,
    UNIQUE (fecha, persona_id)
  );

  -- Quién está asignado a cada salón/puesto del mapa
  CREATE TABLE IF NOT EXISTS ocupacion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lugar TEXT NOT NULL,
    persona_id INTEGER NOT NULL UNIQUE REFERENCES personal(id),
    rol TEXT NOT NULL CHECK (rol IN ('teacher', 'asistente'))
  );

  -- Guardias del día (baños, escaleras, valla, receso)
  CREATE TABLE IF NOT EXISTS guardias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha TEXT NOT NULL,
    zona TEXT NOT NULL,
    persona_id INTEGER NOT NULL REFERENCES personal(id),
    UNIQUE (fecha, persona_id)
  );
`);

// ----- Utilidades -----
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function idPersona(nombre) {
  const fila = db.prepare('SELECT id FROM personal WHERE nombre = ?').get(nombre);
  if (!fila) throw new Error(`No existe en la base de datos: ${nombre}`);
  return fila.id;
}

function transaccion(fn) {
  db.exec('BEGIN');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

// ----- Personal de ejemplo -----
// INSERT OR IGNORE: solo agrega a quien todavía no existe (el nombre es único),
// así que también llena las bases de datos que ya tenían el personal anterior.
const PERSONAL_INICIAL = {
  teacher: [
    'Ana García', 'Luis Martínez', 'Martha Rodríguez', 'Javier López',
    'Patricia Morales', 'Roberto Díaz', 'Gabriela Torres', 'Fernando Ruiz',
    'Claudia Vargas', 'Ricardo Mendoza'
  ],
  asistente: [
    'Carlos Pérez', 'Sofía Ramírez', 'María González', 'José Hernández', 'Laura Flores',
    'Andrea Castillo', 'Diego Navarro', 'Valeria Ortiz', 'Miguel Reyes', 'Daniela Herrera',
    'Jorge Silva', 'Fernanda Rojas', 'Alberto Cruz'
  ]
};

{
  const insertar = db.prepare('INSERT OR IGNORE INTO personal (nombre, tipo) VALUES (?, ?)');
  transaccion(() => {
    for (const [tipo, nombres] of Object.entries(PERSONAL_INICIAL)) {
      nombres.forEach(n => insertar.run(n, tipo));
    }
  });
}

if (db.prepare('SELECT COUNT(*) AS n FROM coordinadores').get().n === 0) {
  const { hash, salt } = hashPassword('12345');
  db.prepare('INSERT INTO coordinadores (usuario, password_hash, salt) VALUES (?, ?, ?)')
    .run('fanny', hash, salt);
}

// ===== ACCIONES QUE PUEDE PEDIR LA INTERFAZ =====
const acciones = {
  // --- Coordinadores ---
  registrarCoordinador({ usuario, password }) {
    if (db.prepare('SELECT 1 FROM coordinadores WHERE usuario = ?').get(usuario)) return false;
    const { hash, salt } = hashPassword(password);
    db.prepare('INSERT INTO coordinadores (usuario, password_hash, salt) VALUES (?, ?, ?)')
      .run(usuario, hash, salt);
    return true;
  },

  validarLogin({ usuario, password }) {
    const fila = db.prepare('SELECT password_hash, salt FROM coordinadores WHERE usuario = ?').get(usuario);
    if (!fila) return false;
    const { hash } = hashPassword(password, fila.salt);
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(fila.password_hash, 'hex'));
  },

  // --- Personal ---
  listarPersonal() {
    return db.prepare('SELECT id, nombre, tipo, telefono FROM personal WHERE activo = 1 ORDER BY nombre').all();
  },

  agregarPersona({ nombre, tipo, telefono = null }) {
    db.prepare('INSERT INTO personal (nombre, tipo, telefono) VALUES (?, ?, ?)').run(nombre, tipo, telefono);
    return true;
  },

  // --- Asistencias ---
  asistenciasDelDia({ fecha }) {
    return db.prepare(`
      SELECT p.nombre, p.tipo, a.estado, a.hora, a.justificacion, a.observaciones
      FROM asistencias a JOIN personal p ON p.id = a.persona_id
      WHERE a.fecha = ?`).all(fecha);
  },

  guardarAsistencia({ fecha, nombre, estado, hora = null, justificacion = null }) {
    db.prepare(`
      INSERT INTO asistencias (fecha, persona_id, estado, hora, justificacion)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (fecha, persona_id) DO UPDATE SET
        estado = excluded.estado, hora = excluded.hora, justificacion = excluded.justificacion`)
      .run(fecha, idPersona(nombre), estado, hora, justificacion);
    return true;
  },

  guardarObservacion({ fecha, nombre, observaciones }) {
    db.prepare(`
      INSERT INTO asistencias (fecha, persona_id, observaciones) VALUES (?, ?, ?)
      ON CONFLICT (fecha, persona_id) DO UPDATE SET observaciones = excluded.observaciones`)
      .run(fecha, idPersona(nombre), observaciones);
    return true;
  },

  // Fechas (AAAA-MM-DD) entre "desde" y "hasta" que tienen asistencias registradas
  diasConRegistros({ desde, hasta }) {
    return db.prepare(`
      SELECT DISTINCT fecha FROM asistencias
      WHERE fecha BETWEEN ? AND ? AND estado IS NOT NULL
      ORDER BY fecha`).all(desde, hasta).map(f => f.fecha);
  },

  // --- Mapa (ocupación de salones) ---
  obtenerOcupacion() {
    const filas = db.prepare(`
      SELECT o.lugar, o.rol, p.nombre
      FROM ocupacion o JOIN personal p ON p.id = o.persona_id
      ORDER BY o.id`).all();
    const ocupacion = {};
    filas.forEach(f => {
      if (!ocupacion[f.lugar]) ocupacion[f.lugar] = { teacher: null, asistentes: [] };
      if (f.rol === 'teacher') ocupacion[f.lugar].teacher = f.nombre;
      else ocupacion[f.lugar].asistentes.push(f.nombre);
    });
    return ocupacion;
  },

  guardarOcupacion({ ocupacion }) {
    const insertar = db.prepare('INSERT INTO ocupacion (lugar, persona_id, rol) VALUES (?, ?, ?)');
    transaccion(() => {
      db.exec('DELETE FROM ocupacion');
      for (const [lugar, data] of Object.entries(ocupacion)) {
        if (data.teacher) insertar.run(lugar, idPersona(data.teacher), 'teacher');
        (data.asistentes || []).forEach(a => insertar.run(lugar, idPersona(a), 'asistente'));
      }
    });
    return true;
  },

  // --- Guardias ---
  guardiasDelDia({ fecha }) {
    const filas = db.prepare(`
      SELECT g.zona, p.nombre
      FROM guardias g JOIN personal p ON p.id = g.persona_id
      WHERE g.fecha = ? ORDER BY g.id`).all(fecha);
    const resultado = {};
    filas.forEach(f => (resultado[f.zona] ||= []).push(f.nombre));
    return resultado;
  },

  guardarGuardias({ fecha, asignaciones }) {
    const insertar = db.prepare('INSERT INTO guardias (fecha, zona, persona_id) VALUES (?, ?, ?)');
    transaccion(() => {
      db.prepare('DELETE FROM guardias WHERE fecha = ?').run(fecha);
      for (const [zona, nombres] of Object.entries(asignaciones)) {
        nombres.forEach(n => insertar.run(fecha, zona, idPersona(n)));
      }
    });
    return true;
  }
};

module.exports = { acciones, rutaBD };
