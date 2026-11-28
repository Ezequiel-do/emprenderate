const resenaModel = require('../models/resenaModel');

async function index(req, res, next) {
  try {
    const metricas = await resenaModel.metricasPorEmpresario(req.session.usuario.id);
    const mejorNegocio = metricas.negocios[0] || null;
    res.render('dashboard/index', {
      titulo: 'Panel de resultados',
      metricas,
      mejorNegocio,
      estrellaData: [1, 2, 3, 4, 5].map((estrella) => {
        const fila = metricas.estrellas.find((item) => Number(item.calificacion) === estrella);
        return fila ? Number(fila.total) : 0;
      })
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { index };
