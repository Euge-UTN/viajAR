const pool = require('../config/database');

// CONSULTAR LAS MEDALLAS DEL USUARIO
const obtenerMedallas = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                m.id_medalla,
                m.codigo_logro,
                m.nombre,
                m.descripcion,
                m.tipo_condicion,
                m.valor_objetivo,
                CASE
                    WHEN um.id_usuario IS NOT NULL THEN TRUE
                    ELSE FALSE
                END AS obtenida,
                um.fecha_desbloqueo
            FROM medalla m
            LEFT JOIN usuario_medalla um
                ON m.id_medalla = um.id_medalla
                AND um.id_usuario = $1
            WHERE m.activo = TRUE
            ORDER BY m.id_medalla;
        `, [req.usuario.id]);

        return res.status(200).json({
            medallas: resultado.rows
        });

    } catch (error) {
        console.error('Error al consultar medallas:', error);

        return res.status(500).json({
            mensaje: 'Error al consultar las medallas'
        });
    }
};

module.exports = {
    obtenerMedallas
};