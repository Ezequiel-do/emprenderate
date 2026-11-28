const negocioModel = require('../models/negocioModel');
const resenaModel = require('../models/resenaModel');

function datosValidos(req) {
  const calificacion = Number(req.body.calificacion);
  const comentario = (req.body.comentario || '').trim();
  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5 || !comentario) {
    throw new Error('Selecciona de 1 a 5 estrellas y escribe un comentario.');
  }
  return { calificacion, comentario };
}

async function crear(req, res, next) {
  try {
    const negocio = await negocioModel.buscarPorId(req.params.id);
    if (!negocio) {
      req.session.flash = { tipo: 'error', mensaje: 'No encontramos ese negocio.' };
      return res.redirect('/');
    }
    if (negocio.usuario_id === req.session.usuario.id) {
      req.session.flash = { tipo: 'error', mensaje: 'No puedes reseñar tu propio negocio.' };
      return res.redirect(`/negocios/${negocio.id}`);
    }
    const { calificacion, comentario } = datosValidos(req);
    await resenaModel.crear({
      negocioId: negocio.id, usuarioId: req.session.usuario.id, calificacion, comentario
    });
    req.session.flash = { tipo: 'success', mensaje: 'Gracias por compartir tu opinión.' };
    res.redirect(`/negocios/${negocio.id}`);
  } catch (error) {
    if (error.message.startsWith('Selecciona')) {
      req.session.flash = { tipo: 'error', mensaje: error.message };
      return res.redirect(`/negocios/${req.params.id}`);
    }
    next(error);
  }
}

async function editar(req, res, next) {
  try {
    const resena = await resenaModel.buscarPropia(req.params.id, req.session.usuario.id);
    if (!resena) {
      req.session.flash = { tipo: 'error', mensaje: 'No tienes permiso para editar esa reseña.' };
      return res.redirect('/');
    }
    const { calificacion, comentario } = datosValidos(req);
    await resenaModel.actualizar(resena.id, req.session.usuario.id, calificacion, comentario);
    req.session.flash = { tipo: 'success', mensaje: 'Tu reseña se actualizó.' };
    res.redirect(`/negocios/${resena.negocio_id}`);
  } catch (error) {
    if (error.message.startsWith('Selecciona')) {
      req.session.flash = { tipo: 'error', mensaje: error.message };
      return res.redirect('/');
    }
    next(error);
  }
}

async function eliminar(req, res, next) {
  try {
    const resena = await resenaModel.buscarPropia(req.params.id, req.session.usuario.id);
    if (!resena) {
      req.session.flash = { tipo: 'error', mensaje: 'No tienes permiso para eliminar esa reseña.' };
      return res.redirect('/');
    }
    await resenaModel.eliminar(resena.id, req.session.usuario.id);
    req.session.flash = { tipo: 'success', mensaje: 'Tu reseña se eliminó.' };
    res.redirect(`/negocios/${resena.negocio_id}`);
  } catch (error) {
    next(error);
  }
}

module.exports = { crear, editar, eliminar };
