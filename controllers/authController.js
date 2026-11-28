const bcrypt = require('bcryptjs');
const usuarioModel = require('../models/usuarioModel');

function mostrarLogin(_req, res) {
  res.render('auth/login', { titulo: 'Iniciar sesión' });
}

function mostrarRegistro(_req, res) {
  res.render('auth/register', { titulo: 'Crear cuenta' });
}

async function registrar(req, res, next) {
  const nombre = (req.body.nombre || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const rol = req.body.rol;
  if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6 ||
      !['usuario', 'empresario'].includes(rol)) {
    req.session.flash = { tipo: 'error', mensaje: 'Completa los datos correctamente. La contraseña debe tener al menos 6 caracteres.' };
    return res.redirect('/register');
  }
  try {
    const existente = await usuarioModel.buscarPorEmail(email);
    if (existente) {
      req.session.flash = { tipo: 'error', mensaje: 'Ese correo ya está registrado.' };
      return res.redirect('/register');
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const id = await usuarioModel.crear({ nombre, email, passwordHash, rol });
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.usuario = { id, nombre, email, rol };
      req.session.flash = { tipo: 'success', mensaje: 'Tu cuenta se creó correctamente.' };
      res.redirect('/');
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      req.session.flash = { tipo: 'error', mensaje: 'Ese correo ya está registrado.' };
      return res.redirect('/register');
    }
    next(error);
  }
}

async function iniciarSesion(req, res, next) {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  try {
    const usuario = await usuarioModel.buscarPorEmail(email);
    if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
      req.session.flash = { tipo: 'error', mensaje: 'Correo o contraseña incorrectos.' };
      return res.redirect('/login');
    }
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.usuario = {
        id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol
      };
      req.session.flash = { tipo: 'success', mensaje: `Bienvenido, ${usuario.nombre}.` };
      res.redirect(usuario.rol === 'empresario' ? '/dashboard' : '/');
    });
  } catch (error) {
    next(error);
  }
}

function cerrarSesion(req, res, next) {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('emprenderate.sid');
    res.redirect('/');
  });
}

module.exports = { mostrarLogin, mostrarRegistro, registrar, iniciarSesion, cerrarSesion };
