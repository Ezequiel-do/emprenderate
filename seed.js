require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./config/db');

async function seed() {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const nombresCategorias = ['Restaurantes', 'Cafeterías', 'Belleza y bienestar', 'Comercio local', 'Servicios'];
    for (const nombre of nombresCategorias) {
      await connection.execute('INSERT IGNORE INTO categorias (nombre) VALUES (?)', [nombre]);
    }

    const passwordHash = await bcrypt.hash('123456', 12);
    const cuentas = [
      ['Emprendedor Demo', 'empresario@demo.com', 'empresario'],
      ['Cliente Demo', 'usuario@demo.com', 'usuario']
    ];
    for (const [nombre, email, rol] of cuentas) {
      await connection.execute(
        `INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), password_hash = VALUES(password_hash), rol = VALUES(rol)`,
        [nombre, email, passwordHash, rol]
      );
    }
    const [[empresario]] = await connection.execute('SELECT id FROM usuarios WHERE email = ?', ['empresario@demo.com']);
    const [[cliente]] = await connection.execute('SELECT id FROM usuarios WHERE email = ?', ['usuario@demo.com']);
    const [categorias] = await connection.execute('SELECT id, nombre FROM categorias');
    const categoriaId = (nombre) => {
      const categoria = categorias.find((item) => item.nombre === nombre);
      if (!categoria) throw new Error(`No se pudo encontrar la categoría ${nombre}.`);
      return categoria.id;
    };

    const ejemplos = [
      ['Café Brújula', 'Brújula Café', 'Cafeterías', 'Café de especialidad y repostería artesanal en un espacio acogedor.', 'Av. Los Álamos 245, Chiclayo', 'hola@brujulacafe.pe', '51987654321'],
      ['La Olla Norteña', 'Olla Norteña', 'Restaurantes', 'Sabores tradicionales del norte preparados con ingredientes locales.', 'Calle Los Pinos 182, Chiclayo', 'reservas@ollanortena.pe', '51981234567'],
      ['Estudio Lúmina', 'Lúmina', 'Belleza y bienestar', 'Cuidado personal y bienestar con atención cercana y profesional.', 'Jr. Las Gardenias 520, Lambayeque', 'citas@lumina.pe', '51976543210'],
      ['Mercado Raíz', 'Raíz Mercado', 'Comercio local', 'Productos de productores y emprendimientos de nuestra región.', 'Av. Grau 810, Chiclayo', 'hola@raizmercado.pe', '51995432123']
    ];
    const negocioIds = [];
    for (const [nombre, marca, categoria, descripcion, direccion, correo, whatsapp] of ejemplos) {
      await connection.execute(
        `INSERT INTO negocios
          (usuario_id, categoria_id, nombre_negocio, marca, descripcion, direccion, correo_contacto, whatsapp)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?
         WHERE NOT EXISTS (SELECT 1 FROM negocios WHERE usuario_id = ? AND nombre_negocio = ?)`,
        [empresario.id, categoriaId(categoria), nombre, marca, descripcion, direccion, correo, whatsapp, empresario.id, nombre]
      );
      const [[negocio]] = await connection.execute(
        'SELECT id FROM negocios WHERE usuario_id = ? AND nombre_negocio = ?',
        [empresario.id, nombre]
      );
      negocioIds.push(negocio.id);
    }

    const ejemplosResenas = [
      [negocioIds[0], 5, 'Excelente café y una atención muy amable.'],
      [negocioIds[0], 4, 'Un lugar tranquilo, volveré pronto.'],
      [negocioIds[1], 5, 'Los platos norteños estuvieron deliciosos.'],
      [negocioIds[1], 4, 'Buena sazón y porciones generosas.'],
      [negocioIds[2], 5, 'Muy profesionales y atentos durante toda la visita.'],
      [negocioIds[3], 5, 'Me encanta encontrar productos locales de calidad.']
    ];
    for (const [negocioId, calificacion, comentario] of ejemplosResenas) {
      await connection.execute(
        `INSERT INTO resenas (negocio_id, usuario_id, calificacion, comentario)
         SELECT ?, ?, ?, ? WHERE NOT EXISTS
         (SELECT 1 FROM resenas WHERE negocio_id = ? AND usuario_id = ? AND comentario = ?)`,
        [negocioId, cliente.id, calificacion, comentario, negocioId, cliente.id, comentario]
      );
    }
    await connection.commit();
    console.log('Datos demo listos. Contraseña para ambas cuentas: 123456');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await db.end();
  }
}

seed().catch((error) => {
  console.error('No se pudieron cargar los datos demo:', error);
  process.exitCode = 1;
});
