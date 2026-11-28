const db = require('../config/db');

async function buscarPorEmail(email) {
  const [rows] = await db.execute(
    'SELECT id, nombre, email, password_hash, rol, creado_en FROM usuarios WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

async function crear({ nombre, email, passwordHash, rol }) {
  const [result] = await db.execute(
    'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)',
    [nombre, email, passwordHash, rol]
  );
  return result.insertId;
}

module.exports = { buscarPorEmail, crear };
