require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const authRoutes = require('./routes/authRoutes');
const negocioRoutes = require('./routes/negocioRoutes');
const resenaRoutes = require('./routes/resenaRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const port = Number(process.env.PORT || 3000);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  name: 'emprenderate.sid',
  secret: process.env.SESSION_SECRET || 'clave_secreta_ra3',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 }
}));
app.use((req, res, next) => {
  res.locals.usuarioActual = req.session.usuario || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

app.use(authRoutes);
app.use(dashboardRoutes);
app.use(resenaRoutes);
app.use(negocioRoutes);

app.use((req, res) => {
  res.status(404).render('error', { titulo: 'Página no encontrada', mensaje: 'La página que buscas no existe.' });
});

app.use((error, req, res, _next) => {
  console.error(error);
  if (req.files) {
    const fs = require('fs');
    Object.values(req.files).flat().forEach((file) => {
      fs.promises.unlink(file.path).catch((unlinkError) => {
        if (unlinkError.code !== 'ENOENT') console.error(unlinkError);
      });
    });
  }
  const status = String(error.code || '').startsWith('LIMIT_') || error.code === 'INVALID_IMAGE_TYPE' ? 400 : 500;
  res.status(status).render('error', {
    titulo: status === 400 ? 'Archivo no válido' : 'Ocurrió un error',
    mensaje: status === 400 ? 'Usa hasta 3 imágenes JPG, PNG o WEBP de máximo 5 MB cada una.' : 'No pudimos completar la solicitud. Inténtalo nuevamente.'
  });
});

if (require.main === module) {
  app.listen(port, () => console.log(`EmprendeRate disponible en http://localhost:${port}`));
}

module.exports = app;
