const express = require('express');
const controller = require('../controllers/resenaController');
const { requerirAuth } = require('../middlewares/authMiddleware');
const router = express.Router();

router.post('/negocios/:id/resenas', requerirAuth, controller.crear);
router.post('/resenas/:id/editar', requerirAuth, controller.editar);
router.post('/resenas/:id/eliminar', requerirAuth, controller.eliminar);

module.exports = router;
