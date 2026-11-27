const express = require('express');
const router = express.Router();

const {
    marcarComoVisitado,
    obtenerLugaresVisitados
} = require('../controllers/lugarVisitadoController');

// CONSULTAR LOS LUGARES VISITADOS
router.get('/', obtenerLugaresVisitados);

// MARCAR UN LUGAR COMO VISITADO
router.post('/:idLugar', marcarComoVisitado);

module.exports = router;
