const express = require('express');
const router = express.Router();

const {
    obtenerActividades,
    obtenerActividadPorId,
    crearActividad,
    actualizarActividad,
    eliminarActividad
} = require('../controllers/actividadController');

// Consultar actividades de un lugar
router.get('/lugar/:idLugar', obtenerActividades);

// Crear una actividad
router.post('/', crearActividad);

// Consultar una actividad por ID
router.get('/:id', obtenerActividadPorId);

// Modificar una actividad
router.put('/:id', actualizarActividad);

// Eliminar una actividad
router.delete('/:id', eliminarActividad);

module.exports = router;
