const express = require('express');
const router = express.Router();

const verificarToken = require('../middlewares/authMiddleware');

const {
    crearResena,
    obtenerResenasPorLugar,
    obtenerResenas,
    eliminarResena
} = require('../controllers/resenaController');

router.get('/', verificarToken, obtenerResenas);

router.get('/lugar/:idLugar', obtenerResenasPorLugar);

router.post('/:idLugar', verificarToken, crearResena);

router.delete('/:idResena', verificarToken, eliminarResena);

module.exports = router;