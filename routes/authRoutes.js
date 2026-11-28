const express = require('express');
const controller = require('../controllers/authController');
const { soloInvitados, requerirAuth } = require('../middlewares/authMiddleware');
const router = express.Router();

router.get('/login', soloInvitados, controller.mostrarLogin);
router.post('/login', soloInvitados, controller.iniciarSesion);
router.get('/register', soloInvitados, controller.mostrarRegistro);
router.post('/register', soloInvitados, controller.registrar);
router.post('/logout', requerirAuth, controller.cerrarSesion);

module.exports = router;
