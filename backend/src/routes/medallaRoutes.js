const express = require('express');
const router = express.Router();

const verificarToken = require('../middlewares/authMiddleware');

const {
    obtenerMedallas
} = require('../controllers/medallaController');

// CONSULTAR LAS MEDALLAS DEL USUARIO
router.get('/', verificarToken, obtenerMedallas);

module.exports = router;