const pool = require('../config/database');
const { verificarMedallasViajes } = require('../services/medallaService');

// CONSULTAR TODOS LOS VIAJES DEL USUARIO
const obtenerViajes = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                v.id_viaje,
                v.id_localidad,
                v.id_provincia,
                v.id_lugar,
                v.tipo_destino,
                v.nombre,
                v.fecha_creacion,
                v.fecha_inicio,
                v.fecha_fin,
                v.presupuesto,
                v.estado,

                CASE
                    WHEN v.tipo_destino = 'localidad' THEN l.nombre
                    WHEN v.tipo_destino = 'provincia' THEN p.nombre
                    WHEN v.tipo_destino = 'lugar_turistico' THEN lt.nombre
                END AS destino,

                COALESCE(l.nombre, ll.nombre) AS localidad,

                CASE
                    WHEN v.tipo_destino = 'localidad' THEN plocal.nombre
                    WHEN v.tipo_destino = 'provincia' THEN p.nombre
                    WHEN v.tipo_destino = 'lugar_turistico' THEN pt.nombre
                END AS provincia

            FROM viaje v

            LEFT JOIN localidad l
                ON v.id_localidad = l.id_localidad

            LEFT JOIN provincia plocal
                ON l.id_provincia = plocal.id_provincia

            LEFT JOIN provincia p
                ON v.id_provincia = p.id_provincia

            LEFT JOIN lugar_turistico lt
                ON v.id_lugar = lt.id_lugar

            LEFT JOIN localidad ll
                ON lt.id_localidad = ll.id_localidad

            LEFT JOIN provincia pt
                ON ll.id_provincia = pt.id_provincia

            WHERE v.id_usuario = $1
              AND v.activo = TRUE

            ORDER BY v.fecha_inicio;
        `, [req.usuario.id]);

        res.status(200).json(resultado.rows);

    } catch (error) {
        console.error('Error al consultar viajes:', error);
        res.status(500).json({
            mensaje: 'Error al consultar los viajes'
        });
    }
};

// CONSULTAR UN VIAJE POR ID
const obtenerViajePorId = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            SELECT
                v.id_viaje,
                v.id_localidad,
                v.id_provincia,
                v.id_lugar,
                v.tipo_destino,
                v.nombre,
                v.fecha_creacion,
                v.fecha_inicio,
                v.fecha_fin,
                v.presupuesto,
                v.estado,

                CASE
                    WHEN v.tipo_destino = 'localidad' THEN l.nombre
                    WHEN v.tipo_destino = 'provincia' THEN p.nombre
                    WHEN v.tipo_destino = 'lugar_turistico' THEN lt.nombre
                END AS destino,

                COALESCE(l.nombre, ll.nombre) AS localidad,

                CASE
                    WHEN v.tipo_destino = 'localidad' THEN plocal.nombre
                    WHEN v.tipo_destino = 'provincia' THEN p.nombre
                    WHEN v.tipo_destino = 'lugar_turistico' THEN pt.nombre
                END AS provincia

            FROM viaje v

            LEFT JOIN localidad l
                ON v.id_localidad = l.id_localidad

            LEFT JOIN provincia plocal
                ON l.id_provincia = plocal.id_provincia

            LEFT JOIN provincia p
                ON v.id_provincia = p.id_provincia

            LEFT JOIN lugar_turistico lt
                ON v.id_lugar = lt.id_lugar

            LEFT JOIN localidad ll
                ON lt.id_localidad = ll.id_localidad

            LEFT JOIN provincia pt
                ON ll.id_provincia = pt.id_provincia

            WHERE v.id_viaje = $1
              AND v.id_usuario = $2
              AND v.activo = TRUE;
        `, [id, req.usuario.id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Viaje no encontrado'
            });
        }

        res.status(200).json(resultado.rows[0]);

    } catch (error) {
        console.error('Error al consultar el viaje:', error);
        res.status(500).json({
            mensaje: 'Error al consultar el viaje'
        });
    }
};

// CREAR UN VIAJE
const crearViaje = async (req, res) => {
    try {
        const {
            id_localidad,
            id_provincia,
            id_lugar,
            tipo_destino,
            nombre,
            fecha_inicio,
            fecha_fin,
            presupuesto
        } = req.body;

        if (!nombre || !nombre.trim() || !fecha_inicio || !fecha_fin) {
            return res.status(400).json({
                mensaje: 'Nombre y fechas son obligatorios'
            });
        }

        if (!['localidad', 'provincia', 'lugar_turistico'].includes(tipo_destino)) {
            return res.status(400).json({
                mensaje: 'El tipo de destino no es válido'
            });
        }

        if (tipo_destino === 'localidad' && !id_localidad) {
            return res.status(400).json({
                mensaje: 'Debe seleccionar una localidad'
            });
        }

        if (tipo_destino === 'provincia' && !id_provincia) {
            return res.status(400).json({
                mensaje: 'Debe seleccionar una provincia'
            });
        }

        if (tipo_destino === 'lugar_turistico' && !id_lugar) {
            return res.status(400).json({
                mensaje: 'Debe seleccionar un lugar turístico'
            });
        }

        if (fecha_fin < fecha_inicio) {
            return res.status(400).json({
                mensaje: 'La fecha de fin no puede ser anterior a la fecha de inicio'
            });
        }

        if (presupuesto != null && presupuesto < 0) {
            return res.status(400).json({
                mensaje: 'El presupuesto no puede ser negativo'
            });
        }

        const resultado = await pool.query(`
            INSERT INTO viaje (
                id_usuario,
                id_localidad,
                id_provincia,
                id_lugar,
                tipo_destino,
                nombre,
                fecha_inicio,
                fecha_fin,
                presupuesto,
                estado
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Planificado')
            RETURNING *;
        `, [
            req.usuario.id,
            tipo_destino === 'localidad' ? id_localidad : null,
            tipo_destino === 'provincia' ? id_provincia : null,
            tipo_destino === 'lugar_turistico' ? id_lugar : null,
            tipo_destino,
            nombre.trim(),
            fecha_inicio,
            fecha_fin,
            presupuesto ?? null
        ]);

        res.status(201).json({
            mensaje: 'Viaje creado correctamente',
            viaje: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al crear viaje:', error);
        res.status(500).json({
            mensaje: 'Error al crear el viaje'
        });
    }
};

// MODIFICAR UN VIAJE
const actualizarViaje = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            id_localidad,
            id_provincia,
            id_lugar,
            tipo_destino,
            nombre,
            fecha_inicio,
            fecha_fin,
            presupuesto,
            estado
        } = req.body || {};

        // VERIFICAR SI EL VIAJE EXISTE Y SI ESTÁ FINALIZADO
        const viajeExistente = await pool.query(`
            SELECT estado
            FROM viaje
            WHERE id_viaje = $1
              AND id_usuario = $2
              AND activo = TRUE;
        `, [id, req.usuario.id]);

        if (viajeExistente.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Viaje no encontrado'
            });
        }

        if (viajeExistente.rows[0].estado === 'Finalizado') {
            return res.status(400).json({
                mensaje: 'No se puede modificar un viaje finalizado'
            });
        }

        if (!nombre || !nombre.trim() || !fecha_inicio || !fecha_fin || !estado) {
            return res.status(400).json({
                mensaje: 'Todos los campos obligatorios deben completarse'
            });
        }

        if (!['localidad', 'provincia', 'lugar_turistico'].includes(tipo_destino)) {
            return res.status(400).json({
                mensaje: 'El tipo de destino no es válido'
            });
        }

        if (tipo_destino === 'localidad' && !id_localidad) {
            return res.status(400).json({
                mensaje: 'Debe seleccionar una localidad'
            });
        }

        if (tipo_destino === 'provincia' && !id_provincia) {
            return res.status(400).json({
                mensaje: 'Debe seleccionar una provincia'
            });
        }

        if (tipo_destino === 'lugar_turistico' && !id_lugar) {
            return res.status(400).json({
                mensaje: 'Debe seleccionar un lugar turístico'
            });
        }

        if (fecha_fin < fecha_inicio) {
            return res.status(400).json({
                mensaje: 'La fecha de fin no puede ser anterior a la fecha de inicio'
            });
        }

        if (presupuesto != null && presupuesto < 0) {
            return res.status(400).json({
                mensaje: 'El presupuesto no puede ser negativo'
            });
        }

        const resultado = await pool.query(`
            UPDATE viaje
            SET
                id_localidad = $1,
                id_provincia = $2,
                id_lugar = $3,
                tipo_destino = $4,
                nombre = $5,
                fecha_inicio = $6,
                fecha_fin = $7,
                presupuesto = $8,
                estado = $9,
                fecha_modificacion = CURRENT_TIMESTAMP
            WHERE id_viaje = $10
              AND id_usuario = $11
              AND activo = TRUE
            RETURNING *;
        `, [
            tipo_destino === 'localidad' ? id_localidad : null,
            tipo_destino === 'provincia' ? id_provincia : null,
            tipo_destino === 'lugar_turistico' ? id_lugar : null,
            tipo_destino,
            nombre.trim(),
            fecha_inicio,
            fecha_fin,
            presupuesto ?? null,
            estado,
            id,
            req.usuario.id
        ]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Viaje no encontrado'
            });
        }

        if (resultado.rows[0].estado === 'Finalizado') {
            await verificarMedallasViajes(req.usuario.id);
        }

        res.status(200).json({
            mensaje: 'Viaje actualizado correctamente',
            viaje: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar viaje:', error);
        res.status(500).json({
            mensaje: 'Error al actualizar el viaje'
        });
    }
};

// BUSCAR DESTINOS PARA UN VIAJE
const buscarDestinosViaje = async (req, res) => {
    try {
        const { busqueda } = req.query;

        if (!busqueda || busqueda.trim().length < 4) {
            return res.status(200).json([]);
        }

        const termino = `%${busqueda.trim()}%`;

        const resultado = await pool.query(`
            SELECT
                'lugar_turistico' AS tipo_destino,
                lt.id_lugar AS id_destino,
                lt.nombre AS destino,
                l.nombre AS localidad,
                p.nombre AS provincia
            FROM lugar_turistico lt
            INNER JOIN localidad l
                ON lt.id_localidad = l.id_localidad
            INNER JOIN provincia p
                ON l.id_provincia = p.id_provincia
            WHERE lt.activo = TRUE
              AND (
                  lt.nombre ILIKE $1
                  OR l.nombre ILIKE $1
                  OR p.nombre ILIKE $1
              )

            UNION ALL

            SELECT
                'localidad' AS tipo_destino,
                l.id_localidad AS id_destino,
                l.nombre AS destino,
                l.nombre AS localidad,
                p.nombre AS provincia
            FROM localidad l
            INNER JOIN provincia p
                ON l.id_provincia = p.id_provincia
            WHERE l.nombre ILIKE $1

            UNION ALL

            SELECT
                'provincia' AS tipo_destino,
                p.id_provincia AS id_destino,
                p.nombre AS destino,
                NULL AS localidad,
                p.nombre AS provincia
            FROM provincia p
            WHERE p.nombre ILIKE $1

            ORDER BY destino
            LIMIT 30;
        `, [termino]);

        res.status(200).json(resultado.rows);

    } catch (error) {
        console.error('Error al buscar destinos para viajes:', error);
        res.status(500).json({
            mensaje: 'Error al buscar destinos'
        });
    }
};

// ELIMINAR UN VIAJE
const eliminarViaje = async (req, res) => {
    try {
        const { id } = req.params;

        // VERIFICAR SI EL VIAJE YA ESTÁ FINALIZADO
        const viajeExistente = await pool.query(`
            SELECT estado
            FROM viaje
            WHERE id_viaje = $1
              AND id_usuario = $2
              AND activo = TRUE;
        `, [id, req.usuario.id]);

        if (viajeExistente.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Viaje no encontrado'
            });
        }

        if (viajeExistente.rows[0].estado === 'Finalizado') {
            return res.status(400).json({
                mensaje: 'No se puede eliminar un viaje finalizado'
            });
        }

        // ELIMINAR LÓGICAMENTE EL VIAJE
        const resultado = await pool.query(`
            UPDATE viaje
            SET activo = FALSE,
                fecha_modificacion = CURRENT_TIMESTAMP
            WHERE id_viaje = $1
              AND id_usuario = $2
              AND activo = TRUE
            RETURNING id_viaje;
        `, [id, req.usuario.id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Viaje no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Viaje eliminado correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar viaje:', error);
        res.status(500).json({
            mensaje: 'Error al eliminar el viaje'
        });
    }
};

module.exports = {
    obtenerViajes,
    obtenerViajePorId,
    buscarDestinosViaje,
    crearViaje,
    actualizarViaje,
    eliminarViaje
};
