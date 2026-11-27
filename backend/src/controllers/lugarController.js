const pool = require('../config/database');
const { obtenerClima } = require('../services/climaService');

// CONSULTAR TODOS LOS LUGARES
const obtenerLugares = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                lt.id_lugar,
                lt.nombre,
                lt.descripcion,
                lt.direccion,
                lt.latitud,
                lt.longitud,
                lt.imagen_url,
                l.id_localidad,
                l.nombre AS localidad,
                p.id_provincia,
                p.nombre AS provincia,
                e.id_entorno,
                e.nombre AS entorno
            FROM lugar_turistico lt
            INNER JOIN localidad l ON lt.id_localidad = l.id_localidad
            INNER JOIN provincia p ON l.id_provincia = p.id_provincia
            INNER JOIN entorno e ON lt.id_entorno = e.id_entorno
            WHERE lt.activo = TRUE
            ORDER BY lt.nombre;
        `);

        res.status(200).json(resultado.rows);

    } catch (error) {
        console.error('Error al consultar lugares:', error);
        res.status(500).json({ mensaje: 'Error al consultar los lugares turísticos' });
    }
};

// CONSULTAR UN LUGAR POR ID
const obtenerLugarPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            SELECT
                lt.id_lugar,
                lt.nombre,
                lt.descripcion,
                lt.direccion,
                lt.latitud,
                lt.longitud,
                lt.imagen_url,
                l.id_localidad,
                l.nombre AS localidad,
                p.id_provincia,
                p.nombre AS provincia,
                e.id_entorno,
                e.nombre AS entorno
            FROM lugar_turistico lt
            INNER JOIN localidad l ON lt.id_localidad = l.id_localidad
            INNER JOIN provincia p ON l.id_provincia = p.id_provincia
            INNER JOIN entorno e ON lt.id_entorno = e.id_entorno
            WHERE lt.id_lugar = $1 AND lt.activo = TRUE;
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Lugar turístico no encontrado'
            });
        }

        res.status(200).json(resultado.rows[0]);

    } catch (error) {
        console.error('Error al consultar el lugar:', error);
        res.status(500).json({ mensaje: 'Error al consultar el lugar turístico' });
    }
};

// BUSCAR PROVINCIAS, LOCALIDADES Y LUGARES TURÍSTICOS
const buscarLugares = async (req, res) => {
    try {
        const { busqueda } = req.query;

        if (!busqueda || busqueda.trim().length < 4) {
            return res.status(200).json([]);
        }

        const termino = `%${busqueda.trim()}%`;

        const resultado = await pool.query(`
            SELECT *
            FROM (
                -- PROVINCIAS
                SELECT
                    'provincia' AS tipo,
                    p.id_provincia AS id,
                    p.nombre,
                    NULL::VARCHAR AS localidad,
                    p.nombre AS provincia,
                    p.latitud,
                    p.longitud,
                    NULL::VARCHAR AS imagen_url
                FROM provincia p
                WHERE p.nombre ILIKE $1

                UNION ALL

                -- LOCALIDADES
                SELECT
                    'localidad' AS tipo,
                    l.id_localidad AS id,
                    l.nombre,
                    l.nombre AS localidad,
                    p.nombre AS provincia,
                    l.latitud,
                    l.longitud,
                    (
                        SELECT lt.imagen_url
                        FROM lugar_turistico lt
                        INNER JOIN localidad otra_localidad
                            ON lt.id_localidad = otra_localidad.id_localidad
                        WHERE otra_localidad.nombre = l.nombre
                            AND otra_localidad.id_provincia = l.id_provincia
                            AND lt.activo = TRUE
                            AND lt.imagen_url IS NOT NULL
                        ORDER BY lt.id_lugar
                        LIMIT 1
                    ) AS imagen_url
                FROM localidad l
                INNER JOIN provincia p
                    ON l.id_provincia = p.id_provincia
                WHERE l.nombre ILIKE $1

                UNION ALL

                -- LUGARES TURÍSTICOS
                SELECT
                    'lugar_turistico' AS tipo,
                    lt.id_lugar AS id,
                    lt.nombre,
                    l.nombre AS localidad,
                    p.nombre AS provincia,
                    lt.latitud,
                    lt.longitud,
                    lt.imagen_url
                FROM lugar_turistico lt
                INNER JOIN localidad l
                    ON lt.id_localidad = l.id_localidad
                INNER JOIN provincia p
                    ON l.id_provincia = p.id_provincia
                WHERE lt.activo = TRUE
                    AND lt.nombre ILIKE $1
            ) AS resultados
            ORDER BY tipo, nombre;
        `, [termino]);

        res.status(200).json(resultado.rows);

    } catch (error) {
        console.error('Error al buscar destinos:', error);
        res.status(500).json({
            mensaje: 'Error al buscar destinos'
        });
    }
};

// CONSULTAR UNA PROVINCIA POR ID
const obtenerProvinciaPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            SELECT id_provincia, nombre, latitud, longitud
            FROM provincia
            WHERE id_provincia = $1;
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Provincia no encontrada'
            });
        }

        res.status(200).json(resultado.rows[0]);

    } catch (error) {
        console.error('Error al consultar provincia:', error);
        res.status(500).json({
            mensaje: 'Error al consultar la provincia'
        });
    }
};

// CONSULTAR UNA LOCALIDAD POR ID
const obtenerLocalidadPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            SELECT
                l.id_localidad,
                l.nombre,
                l.latitud,
                l.longitud,
                p.id_provincia,
                p.nombre AS provincia
            FROM localidad l
            INNER JOIN provincia p
                ON l.id_provincia = p.id_provincia
            WHERE l.id_localidad = $1;
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Localidad no encontrada'
            });
        }

        res.status(200).json(resultado.rows[0]);

    } catch (error) {
        console.error('Error al consultar localidad:', error);
        res.status(500).json({
            mensaje: 'Error al consultar la localidad'
        });
    }
};

// REGISTRAR UN LUGAR
const crearLugar = async (req, res) => {
    try {
        const {
            id_localidad,
            id_entorno,
            nombre,
            descripcion,
            direccion,
            latitud,
            longitud
        } = req.body;

        if (!id_localidad || !id_entorno || !nombre || !nombre.trim()) {
            return res.status(400).json({
                mensaje: 'Localidad, entorno y nombre son obligatorios'
            });
        }

        const resultado = await pool.query(`
            INSERT INTO lugar_turistico
                (id_localidad, id_entorno, nombre, descripcion,
                 direccion, latitud, longitud)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *;
        `, [
            id_localidad,
            id_entorno,
            nombre.trim(),
            descripcion || null,
            direccion || null,
            latitud ?? null,
            longitud ?? null
        ]);

        res.status(201).json({
            mensaje: 'Lugar turístico creado correctamente',
            lugar: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al crear lugar:', error);
        res.status(500).json({ mensaje: 'Error al crear el lugar turístico' });
    }
};

// MODIFICAR UN LUGAR
const actualizarLugar = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            id_localidad,
            id_entorno,
            nombre,
            descripcion,
            direccion,
            latitud,
            longitud
        } = req.body;

        if (!id_localidad || !id_entorno || !nombre || !nombre.trim()) {
            return res.status(400).json({
                mensaje: 'Localidad, entorno y nombre son obligatorios'
            });
        }

        const resultado = await pool.query(`
            UPDATE lugar_turistico
            SET
                id_localidad = $1,
                id_entorno = $2,
                nombre = $3,
                descripcion = $4,
                direccion = $5,
                latitud = $6,
                longitud = $7,
                fecha_modificacion = CURRENT_TIMESTAMP
            WHERE id_lugar = $8 AND activo = TRUE
            RETURNING *;
        `, [
            id_localidad,
            id_entorno,
            nombre.trim(),
            descripcion || null,
            direccion || null,
            latitud ?? null,
            longitud ?? null,
            id
        ]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Lugar turístico no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Lugar turístico actualizado correctamente',
            lugar: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar lugar:', error);
        res.status(500).json({ mensaje: 'Error al actualizar el lugar turístico' });
    }
};

// DAR DE BAJA UN LUGAR
const eliminarLugar = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(`
            UPDATE lugar_turistico
            SET activo = FALSE,
                fecha_modificacion = CURRENT_TIMESTAMP
            WHERE id_lugar = $1 AND activo = TRUE
            RETURNING id_lugar;
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Lugar turístico no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Lugar turístico dado de baja correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar lugar:', error);
        res.status(500).json({ mensaje: 'Error al dar de baja el lugar turístico' });
    }
};

// CONSULTAR CLIMA DE UN LUGAR TURÍSTICO
const consultarClima = async (req, res) => {
    try {
        const { id } = req.params;
        const { fecha } = req.query;

        if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            return res.status(400).json({
                mensaje: 'Debe proporcionar una fecha válida con formato YYYY-MM-DD'
            });
        }

        const resultado = await pool.query(`
            SELECT latitud, longitud
            FROM lugar_turistico
            WHERE id_lugar = $1 AND activo = TRUE;
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Lugar turístico no encontrado'
            });
        }

        const { latitud, longitud } = resultado.rows[0];

        if (latitud === null || longitud === null) {
            return res.status(400).json({
                mensaje: 'El lugar turístico no tiene coordenadas registradas'
            });
        }

        const clima = await obtenerClima(latitud, longitud, fecha);

        res.status(200).json(clima);

    } catch (error) {
        console.error('Error al consultar el clima:', error.message);

        res.status(error.statusCode || 500).json({
            mensaje: error.message || 'Error al consultar el clima del destino turístico'
        });
    }
};


module.exports = {
    obtenerLugares,
    obtenerLugarPorId,
    buscarLugares,
    crearLugar,
    actualizarLugar,
    eliminarLugar,
    consultarClima,
    obtenerProvinciaPorId,
    obtenerLocalidadPorId
};