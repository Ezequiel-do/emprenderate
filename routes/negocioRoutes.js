const express = require('express');
const controller = require('../controllers/negocioController');
const { requerirEmpresario } = require('../middlewares/authMiddleware');
const upload = require('../config/multer');
const router = express.Router();
const cargarImagenes = upload.fields([
  { name: 'foto_local', maxCount: 1 },
  { name: 'logo_marca', maxCount: 1 },
  { name: 'imagen_qr', maxCount: 1 }
]);

router.get('/mis-negocios', requerirEmpresario, controller.misNegocios);
router.get('/negocios/nuevo', requerirEmpresario, controller.nuevo);
router.post('/negocios', requerirEmpresario, cargarImagenes, controller.crear);
router.get('/negocios/:id/editar', requerirEmpresario, controller.editar);
router.post('/negocios/:id/editar', requerirEmpresario, cargarImagenes, controller.actualizar);
router.post('/negocios/:id/eliminar', requerirEmpresario, controller.eliminar);
router.get('/negocios/:id', controller.detalle);
router.get('/negocios', controller.listar);
router.get('/', controller.listar);

module.exports = router;
