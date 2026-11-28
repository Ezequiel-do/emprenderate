const db = require('../config/db');

async function listarPorNegocio(negocioId) {
  const [rows] = await db.execute(
    `SELECT r.id, r.negocio_id, r.usuario_id, r.calificacion, r.comentario, r.creado_en, r.actualizado_en, u.nombre AS usuario_nombre
     FROM resenas r JOIN usuarios u ON u.id = r.usuario_id
     WHERE r.negocio_id = ? ORDER BY r.creado_en DESC`,
    [negocioId]
  );
  return rows;
}

async function distribucion(negocioId) {
  const [rows] = await db.execute(
    'SELECT calificacion, COUNT(*) AS total FROM resenas WHERE negocio_id = ? GROUP BY calificacion',
    [negocioId]
  );
  return rows;
}

async function crear({ negocioId, usuarioId, calificacion, comentario }) {
  const [result] = await db.execute(
    'INSERT INTO resenas (negocio_id, usuario_id, calificacion, comentario) VALUES (?, ?, ?, ?)',
    [negocioId, usuarioId, calificacion, comentario]
  );
  return result.insertId;
}

async function buscarPropia(id, usuarioId) {
  const [rows] = await db.execute(
    'SELECT id, negocio_id, usuario_id FROM resenas WHERE id = ? AND usuario_id = ?',
    [id, usuarioId]
  );
  return rows[0] || null;
}

async function actualizar(id, usuarioId, calificacion, comentario) {
  const [result] = await db.execute(
    'UPDATE resenas SET calificacion = ?, comentario = ? WHERE id = ? AND usuario_id = ?',
    [calificacion, comentario, id, usuarioId]
  );
  return result.affectedRows > 0;
}

async function eliminar(id, usuarioId) {
  const [result] = await db.execute('DELETE FROM resenas WHERE id = ? AND usuario_id = ?', [id, usuarioId]);
  return result.affectedRows > 0;
}

async function metricasPorEmpresario(usuarioId) {
  const [kpis] = await db.execute(
    `SELECT COUNT(DISTINCT n.id) AS total_negocios,
      COUNT(r.id) AS total_resenas,
      COALESCE(ROUND(AVG(r.calificacion), 1), 0) AS promedio_general
     FROM negocios n LEFT JOIN resenas r ON r.negocio_id = n.id
     WHERE n.usuario_id = ?`,
    [usuarioId]
  );
  const [negocios] = await db.execute(
    `SELECT n.id, n.nombre_negocio, COALESCE(ROUND(AVG(r.calificacion), 1), 0) AS promedio,
      COUNT(r.id) AS total_resenas
     FROM negocios n LEFT JOIN resenas r ON r.negocio_id = n.id
     WHERE n.usuario_id = ? GROUP BY n.id HAVING COUNT(r.id) > 0 ORDER BY promedio DESC, total_resenas DESC`,
    [usuarioId]
  );
  const [estrellas] = await db.execute(
    `SELECT r.calificacion, COUNT(r.id) AS total
     FROM negocios n LEFT JOIN resenas r ON r.negocio_id = n.id
     WHERE n.usuario_id = ? GROUP BY r.calificacion`,
    [usuarioId]
  );
  return { kpis: kpis[0], negocios, estrellas };
}

module.exports = { listarPorNegocio, distribucion, crear, buscarPropia, actualizar, eliminar, metricasPorEmpresario };
