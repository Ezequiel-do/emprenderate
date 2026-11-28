function requerirAuth(req, res, next) {
  if (!req.session.usuario) {
    req.session.flash = { tipo: 'error', mensaje: 'Inicia sesión para continuar.' };
    return res.redirect('/login');
  }
  next();
}

function requerirEmpresario(req, res, next) {
  if (!req.session.usuario) {
    req.session.flash = { tipo: 'error', mensaje: 'Inicia sesión con una cuenta de empresario.' };
    return res.redirect('/login');
  }
  if (req.session.usuario.rol !== 'empresario') {
    req.session.flash = { tipo: 'error', mensaje: 'Esta sección es exclusiva para empresarios.' };
    return res.redirect('/');
  }
  next();
}

function soloInvitados(req, res, next) {
  if (req.session.usuario) return res.redirect('/');
  next();
}

module.exports = { requerirAuth, requerirEmpresario, soloInvitados };
