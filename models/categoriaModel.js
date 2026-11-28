const db = require('../config/db');

async function listar() {
  const [rows] = await db.execute('SELECT id, nombre FROM categorias ORDER BY nombre');
  return rows;
}

module.exports = { listar };
