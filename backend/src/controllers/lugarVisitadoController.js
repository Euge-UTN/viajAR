const pool = require('../config/database');

// VALIDAR IDENTIFICADORES
const esIdValido = (id) => {
    const numero = Number(id);

    return /^[1-9]\d*$/.test(String(id)) &&
        Number.isSafeInteger(numero) &&
        numero <= 2147483647;
};

// MARCAR UN LUGAR COMO VISITADO
const marcarComoVisitado = async (req, res) => {
    try {
        const { idLugar } = req.params;

        // Validar el identificador del lugar
        if (!esIdValido(idLugar)) {
            return res.status(400).json({
                mensaje: 'El ID del lugar no es válido'
            });
        }

        // Verificar que el lugar exista y esté activo
        const lugar = await pool.query(`
            SELECT id_lugar
            FROM lugar_turistico
            WHERE id_lugar = $1
              AND activo = TRUE;
        `, [idLugar]);

        if (lugar.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Lugar turístico no encontrado'
            });
        }

        // Registrar la visita y evitar duplicados
        const resultado = await pool.query(`
            INSERT INTO lugar_visitado (
                id_usuario,
                id_lugar
            )
            VALUES ($1, $2)
            ON CONFLICT (id_usuario, id_lugar) DO NOTHING
            RETURNING *;
        `, [req.usuario.id, idLugar]);

        if (resultado.rows.length === 0) {
            return res.status(409).json({
                mensaje: 'El lugar ya se encuentra marcado como visitado'
            });
        }

        res.status(201).json({
            mensaje: 'Lugar marcado como visitado correctamente',
            visita: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al marcar lugar como visitado:', error);
        res.status(500).json({
            mensaje: 'Error al marcar el lugar como visitado'
        });
    }
};

// CONSULTAR LOS LUGARES VISITADOS DEL USUARIO
const obtenerLugaresVisitados = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                lt.id_lugar,
                lt.nombre,
                lt.descripcion,
                lt.direccion,
                lt.latitud,
                lt.longitud,
                l.id_localidad,
                l.nombre AS localidad,
                p.id_provincia,
                p.nombre AS provincia,
                lv.fecha_visita
            FROM lugar_visitado lv
            INNER JOIN lugar_turistico lt
                ON lv.id_lugar = lt.id_lugar
            INNER JOIN localidad l
                ON lt.id_localidad = l.id_localidad
            INNER JOIN provincia p
                ON l.id_provincia = p.id_provincia
            WHERE lv.id_usuario = $1
              AND lt.activo = TRUE
            ORDER BY lv.fecha_visita DESC;
        `, [req.usuario.id]);

        res.status(200).json({
            lugaresVisitados: resultado.rows
        });

    } catch (error) {
        console.error('Error al consultar lugares visitados:', error);
        res.status(500).json({
            mensaje: 'Error al consultar los lugares visitados'
        });
    }
};

module.exports = {
    marcarComoVisitado,
    obtenerLugaresVisitados
};
