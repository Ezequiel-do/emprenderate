const fs = require('fs');
const path = require('path');
const negocioModel = require('../models/negocioModel');
const categoriaModel = require('../models/categoriaModel');
const resenaModel = require('../models/resenaModel');

function normalizarWhatsApp(valor) {
  const input = (valor || '').trim();
  if (!input) throw new Error('Ingresa un número de WhatsApp o enlace válido.');
  let telefono = input;
  if (/^https?:\/\//i.test(input)) {
    let url;
    try {
      url = new URL(input);
    } catch (_error) {
      throw new Error('Ingresa un número válido o un enlace de WhatsApp válido.');
    }
    telefono = url.searchParams.get('phone') || url.pathname.split('/').filter(Boolean).pop() || '';
  }
  const digits = telefono.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw new Error('WhatsApp debe contener entre 8 y 15 dígitos.');
  }
  const telefonoInternacional = digits.length === 9 ? `51${digits}` : digits;
  return `https://wa.me/${telefonoInternacional}`;
}

function archivoDe(req, campo) {
  return (req.files && req.files[campo] && req.files[campo][0])
    ? `/uploads/${req.files[campo][0].filename}` : null;
}

function quitarArchivo(ruta) {
  if (!ruta || !ruta.startsWith('/uploads/')) return Promise.resolve();
  const uploads = path.resolve(__dirname, '..', 'public', 'uploads');
  const destino = path.resolve(uploads, path.basename(ruta));
  if (!destino.startsWith(`${uploads}${path.sep}`)) return Promise.resolve();
  return fs.promises.unlink(destino).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
}

async function quitarNuevos(req) {
  const archivos = Object.values(req.files || {}).flat().map((file) => `/uploads/${file.filename}`);
  await Promise.all(archivos.map(quitarArchivo));
}

function datosDelFormulario(body, anterior = {}) {
  const nombre = (body.nombre_negocio || '').trim();
  const marca = (body.marca || '').trim();
  const categoriaId = Number(body.categoria_id);
  const direccion = (body.direccion || '').trim();
  const correo = (body.correo_contacto || '').trim();
  if (!nombre || !marca || !Number.isInteger(categoriaId) || categoriaId < 1 || !direccion ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || !(body.descripcion || '').trim()) {
    throw new Error('Completa todos los campos obligatorios con información válida.');
  }
  return {
    categoria_id: categoriaId,
    nombre_negocio: nombre,
    marca,
    descripcion: body.descripcion.trim(),
    direccion,
    correo_contacto: correo,
    whatsapp: normalizarWhatsApp(body.whatsapp),
    foto_local: archivoDe({ files: body.files }, 'foto_local') || anterior.foto_local || null,
    logo_marca: archivoDe({ files: body.files }, 'logo_marca') || anterior.logo_marca || null,
    imagen_qr: archivoDe({ files: body.files }, 'imagen_qr') || anterior.imagen_qr || null
  };
}

async function listar(req, res, next) {
  try {
    const filtros = {
      q: (req.query.q || '').trim(),
      categoria: req.query.categoria || '',
      orden: req.query.orden || 'recientes'
    };
    const [negocios, categorias] = await Promise.all([negocioModel.listar(filtros), categoriaModel.listar()]);
    res.render('negocios/lista', { titulo: 'Negocios locales', negocios, categorias, filtros });
  } catch (error) {
    next(error);
  }
}

async function detalle(req, res, next) {
  try {
    const negocio = await negocioModel.buscarPorId(req.params.id);
    if (!negocio) {
      req.session.flash = { tipo: 'error', mensaje: 'No encontramos ese negocio.' };
      return res.redirect('/');
    }
    const [resenas, distribucion] = await Promise.all([
      resenaModel.listarPorNegocio(negocio.id),
      resenaModel.distribucion(negocio.id)
    ]);
    const conteos = [0, 0, 0, 0, 0, 0];
    distribucion.forEach((fila) => { conteos[Number(fila.calificacion)] = Number(fila.total); });
    res.render('negocios/detalle', {
      titulo: negocio.nombre_negocio,
      negocio,
      resenas,
      conteos,
      esPropietario: Boolean(req.session.usuario && req.session.usuario.id === negocio.usuario_id)
    });
  } catch (error) {
    next(error);
  }
}

async function misNegocios(req, res, next) {
  try {
    const negocios = await negocioModel.listarDelUsuario(req.session.usuario.id);
    res.render('negocios/mis-negocios', { titulo: 'Mis negocios', negocios });
  } catch (error) {
    next(error);
  }
}

async function nuevo(req, res, next) {
  try {
    res.render('negocios/formulario', {
      titulo: 'Registrar negocio', negocio: {}, categorias: await categoriaModel.listar(), accion: 'crear'
    });
  } catch (error) {
    next(error);
  }
}

async function editar(req, res, next) {
  try {
    const negocio = await negocioModel.buscarPropio(req.params.id, req.session.usuario.id);
    if (!negocio) {
      req.session.flash = { tipo: 'error', mensaje: 'No tienes permiso para modificar ese negocio.' };
      return res.redirect('/mis-negocios');
    }
    res.render('negocios/formulario', {
      titulo: 'Editar negocio',
      negocio,
      categorias: await categoriaModel.listar(),
      accion: 'editar'
    });
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    const data = datosDelFormulario(Object.assign({}, req.body, { files: req.files }));
    await negocioModel.crear(req.session.usuario.id, data);
    req.session.flash = { tipo: 'success', mensaje: 'El negocio se registró correctamente.' };
    res.redirect('/mis-negocios');
  } catch (error) {
    await quitarNuevos(req);
    if (error.message.startsWith('Completa') || error.message.startsWith('Ingresa') || error.message.startsWith('WhatsApp')) {
      req.session.flash = { tipo: 'error', mensaje: error.message };
      return res.redirect('/negocios/nuevo');
    }
    next(error);
  }
}

async function actualizar(req, res, next) {
  let anterior;
  let data;
  try {
    anterior = await negocioModel.buscarPropio(req.params.id, req.session.usuario.id);
    if (!anterior) {
      await quitarNuevos(req);
      req.session.flash = { tipo: 'error', mensaje: 'No tienes permiso para modificar ese negocio.' };
      return res.redirect('/mis-negocios');
    }
    data = datosDelFormulario(Object.assign({}, req.body, { files: req.files }), anterior);
    const actualizado = await negocioModel.actualizar(req.params.id, req.session.usuario.id, data);
    if (!actualizado) throw new Error('El negocio ya no está disponible para actualizar.');
  } catch (error) {
    await quitarNuevos(req);
    if (error.message.startsWith('Completa') || error.message.startsWith('Ingresa') || error.message.startsWith('WhatsApp')) {
      req.session.flash = { tipo: 'error', mensaje: error.message };
      return res.redirect(`/negocios/${req.params.id}/editar`);
    }
    return next(error);
  }
  const rutasActuales = new Set([data.foto_local, data.logo_marca, data.imagen_qr]);
  try {
    await Promise.all([anterior.foto_local, anterior.logo_marca, anterior.imagen_qr]
      .filter((ruta) => ruta && !rutasActuales.has(ruta)).map(quitarArchivo));
  } catch (error) {
    return next(error);
  }
  req.session.flash = { tipo: 'success', mensaje: 'Los cambios se guardaron correctamente.' };
  res.redirect('/mis-negocios');
}

async function eliminar(req, res, next) {
  try {
    const negocio = await negocioModel.buscarPropio(req.params.id, req.session.usuario.id);
    if (!negocio) {
      req.session.flash = { tipo: 'error', mensaje: 'No tienes permiso para eliminar ese negocio.' };
      return res.redirect('/mis-negocios');
    }
    await negocioModel.eliminar(req.params.id, req.session.usuario.id);
    await Promise.all([negocio.foto_local, negocio.logo_marca, negocio.imagen_qr].map(quitarArchivo));
    req.session.flash = { tipo: 'success', mensaje: 'El negocio y sus imágenes se eliminaron.' };
    res.redirect('/mis-negocios');
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, detalle, misNegocios, nuevo, editar, crear, actualizar, eliminar };
