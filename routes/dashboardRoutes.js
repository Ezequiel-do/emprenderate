const express = require('express');
const controller = require('../controllers/dashboardController');
const { requerirEmpresario } = require('../middlewares/authMiddleware');
const router = express.Router();

router.get('/dashboard', requerirEmpresario, controller.index);

module.exports = router;
