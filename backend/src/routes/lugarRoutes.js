const express = require('express');
const router = express.Router();

const verificarToken = require('../middlewares/authMiddleware');

const {
    obtenerLugares,
    obtenerLugarPorId,
    buscarLugares,
    crearLugar,
    actualizarLugar,
    eliminarLugar,
    consultarClima
} = require('../controllers/lugarController');

router.get('/', obtenerLugares);

router.get('/buscar', buscarLugares);

router.get('/:id/clima', consultarClima);

router.get('/:id', obtenerLugarPorId);

router.post('/', verificarToken, crearLugar);

router.put('/:id', verificarToken, actualizarLugar);

router.delete('/:id', verificarToken, eliminarLugar);

module.exports = router;
