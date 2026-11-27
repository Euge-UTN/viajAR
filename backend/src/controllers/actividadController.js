const pool = require('../config/database');

// CONSULTAR LAS ACTIVIDADES DE UN LUGAR
const obtenerActividades = async (req, res) => {
    try {
        const { idLugar } = req.params;

        const resultado = await pool.query(
            `SELECT id_actividad, id_lugar, id_usuario, nombre,
                    descripcion, fecha_creacion, fecha_modificacion
             FROM actividad
             WHERE id_lugar = $1
             AND id_usuario = $2
             AND activo = TRUE
             ORDER BY fecha_creacion DESC`,
            [idLugar, req.usuario.id]
        );

        return res.status(200).json({
            actividades: resultado.rows
        });

    } catch (error) {
        console.error('Error al consultar actividades:', error);
        return res.status(500).json({
            mensaje: 'Error al consultar las actividades'
        });
    }
};

// CONSULTAR UNA ACTIVIDAD POR ID
const obtenerActividadPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(
            `SELECT id_actividad, id_lugar, id_usuario, nombre,
                    descripcion, fecha_creacion, fecha_modificacion
             FROM actividad
             WHERE id_actividad = $1
             AND id_usuario = $2
             AND activo = TRUE`,
            [id, req.usuario.id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Actividad no encontrada'
            });
        }

        return res.status(200).json({
            actividad: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al consultar la actividad:', error);
        return res.status(500).json({
            mensaje: 'Error al consultar la actividad'
        });
    }
};

// CREAR UNA ACTIVIDAD
const crearActividad = async (req, res) => {
    try {
        const { id_lugar, nombre, descripcion } = req.body;

        if (!id_lugar || !nombre || !nombre.trim()) {
            return res.status(400).json({
                mensaje: 'El lugar y el nombre son obligatorios'
            });
        }

        const lugar = await pool.query(
            `SELECT id_lugar
             FROM lugar_turistico
             WHERE id_lugar = $1`,
            [id_lugar]
        );

        if (lugar.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Lugar turístico no encontrado'
            });
        }

        const resultado = await pool.query(
            `INSERT INTO actividad
                (id_lugar, id_usuario, nombre, descripcion)
             VALUES ($1, $2, $3, $4)
             RETURNING id_actividad, id_lugar, id_usuario,
                       nombre, descripcion, fecha_creacion`,
            [id_lugar, req.usuario.id, nombre.trim(), descripcion || null]
        );

        return res.status(201).json({
            mensaje: 'Actividad creada correctamente',
            actividad: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al crear la actividad:', error);
        return res.status(500).json({
            mensaje: 'Error al crear la actividad'
        });
    }
};

// MODIFICAR UNA ACTIVIDAD
const actualizarActividad = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion } = req.body;

        if (!nombre || !nombre.trim()) {
            return res.status(400).json({
                mensaje: 'El nombre de la actividad es obligatorio'
            });
        }

        const resultado = await pool.query(
            `UPDATE actividad
             SET nombre = $1,
                 descripcion = $2,
                 fecha_modificacion = CURRENT_TIMESTAMP
             WHERE id_actividad = $3
             AND id_usuario = $4
             AND activo = TRUE
             RETURNING id_actividad, id_lugar, id_usuario,
                       nombre, descripcion, fecha_creacion,
                       fecha_modificacion`,
            [nombre.trim(), descripcion || null, id, req.usuario.id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Actividad no encontrada'
            });
        }

        return res.status(200).json({
            mensaje: 'Actividad modificada correctamente',
            actividad: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al modificar la actividad:', error);
        return res.status(500).json({
            mensaje: 'Error al modificar la actividad'
        });
    }
};

// ELIMINAR UNA ACTIVIDAD (BAJA LÓGICA)
const eliminarActividad = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(
            `UPDATE actividad
             SET activo = FALSE,
                 fecha_modificacion = CURRENT_TIMESTAMP
             WHERE id_actividad = $1
             AND id_usuario = $2
             AND activo = TRUE
             RETURNING id_actividad`,
            [id, req.usuario.id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Actividad no encontrada'
            });
        }

        return res.status(200).json({
            mensaje: 'Actividad eliminada correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar la actividad:', error);
        return res.status(500).json({
            mensaje: 'Error al eliminar la actividad'
        });
    }
};

module.exports = {
    obtenerActividades,
    obtenerActividadPorId,
    crearActividad,
    actualizarActividad,
    eliminarActividad
};
