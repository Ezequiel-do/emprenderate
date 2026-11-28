const db = require('../config/db');

async function listar({ q = '', categoria = '', orden = 'recientes' } = {}) {
  const orderBy = {
    mejor: 'promedio DESC, n.creado_en DESC',
    recientes: 'n.creado_en DESC',
    comentados: 'total_resenas DESC, n.creado_en DESC'
  }[orden] || 'n.creado_en DESC';
  const conditions = [];
  const params = [];
  if (q) {
    conditions.push('(n.nombre_negocio LIKE ? OR n.marca LIKE ? OR n.descripcion LIKE ? OR n.direccion LIKE ?)');
    const pattern = `%${q}%`;
    params.push(pattern, pattern, pattern, pattern);
  }
  if (categoria) {
    conditions.push('n.categoria_id = ?');
    params.push(categoria);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await db.execute(
    `SELECT n.*, c.nombre AS categoria_nombre,
      COALESCE(ROUND(AVG(r.calificacion), 1), 0) AS promedio,
      COUNT(r.id) AS total_resenas
     FROM negocios n
     JOIN categorias c ON c.id = n.categoria_id
     LEFT JOIN resenas r ON r.negocio_id = n.id
     ${where}
     GROUP BY n.id, c.nombre
     ORDER BY ${orderBy}`,
    params
  );
  return rows;
}

async function buscarPorId(id) {
  const [rows] = await db.execute(
    `SELECT n.*, c.nombre AS categoria_nombre, u.nombre AS propietario_nombre,
      COALESCE(ROUND(AVG(r.calificacion), 1), 0) AS promedio,
      COUNT(r.id) AS total_resenas
     FROM negocios n
     JOIN categorias c ON c.id = n.categoria_id
     JOIN usuarios u ON u.id = n.usuario_id
     LEFT JOIN resenas r ON r.negocio_id = n.id
     WHERE n.id = ?
     GROUP BY n.id, c.nombre, u.nombre`,
    [id]
  );
  return rows[0] || null;
}

async function listarDelUsuario(usuarioId) {
  const [rows] = await db.execute(
    `SELECT n.*, c.nombre AS categoria_nombre,
      COALESCE(ROUND(AVG(r.calificacion), 1), 0) AS promedio,
      COUNT(r.id) AS total_resenas
     FROM negocios n
     JOIN categorias c ON c.id = n.categoria_id
     LEFT JOIN resenas r ON r.negocio_id = n.id
     WHERE n.usuario_id = ?
     GROUP BY n.id, c.nombre
     ORDER BY n.creado_en DESC`,
    [usuarioId]
  );
  return rows;
}

async function crear(usuarioId, data) {
  const [result] = await db.execute(
    `INSERT INTO negocios
      (usuario_id, categoria_id, nombre_negocio, marca, descripcion, direccion, correo_contacto, whatsapp, foto_local, logo_marca, imagen_qr)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [usuarioId, data.categoria_id, data.nombre_negocio, data.marca, data.descripcion,
      data.direccion, data.correo_contacto, data.whatsapp, data.foto_local, data.logo_marca, data.imagen_qr]
  );
  return result.insertId;
}

async function actualizar(id, usuarioId, data) {
  const [result] = await db.execute(
    `UPDATE negocios SET categoria_id = ?, nombre_negocio = ?, marca = ?, descripcion = ?,
      direccion = ?, correo_contacto = ?, whatsapp = ?, foto_local = ?, logo_marca = ?, imagen_qr = ?
     WHERE id = ? AND usuario_id = ?`,
    [data.categoria_id, data.nombre_negocio, data.marca, data.descripcion, data.direccion,
      data.correo_contacto, data.whatsapp, data.foto_local, data.logo_marca, data.imagen_qr, id, usuarioId]
  );
  return result.affectedRows > 0 || Boolean(await buscarPropio(id, usuarioId));
}

async function eliminar(id, usuarioId) {
  const [result] = await db.execute('DELETE FROM negocios WHERE id = ? AND usuario_id = ?', [id, usuarioId]);
  return result.affectedRows > 0;
}

async function buscarPropio(id, usuarioId) {
  const [rows] = await db.execute(
    `SELECT id, usuario_id, categoria_id, nombre_negocio, marca, descripcion, direccion,
      correo_contacto, whatsapp, foto_local, logo_marca, imagen_qr
     FROM negocios WHERE id = ? AND usuario_id = ?`,
    [id, usuarioId]
  );
  return rows[0] || null;
}

module.exports = { listar, buscarPorId, listarDelUsuario, crear, actualizar, eliminar, buscarPropio };
