const pool = require('../config/database');
const cloudinary = require('../config/cloudinary');

const {
    verificarMedallasVisitas,
    verificarMedallasResenas
} = require('../services/medallaService');


// VALIDAR IDENTIFICADORES
const esIdValido = (id) => {
    return /^[1-9]\d*$/.test(String(id));
};


// SUBIR UNA IMAGEN A CLOUDINARY
const subirImagen = (archivo) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'viajar/resenas',
                resource_type: 'image'
            },
            (error, resultado) => {
                if (error) {
                    return reject(error);
                }

                resolve(resultado);
            }
        );

        stream.end(archivo.buffer);
    });
};


// OBTENER EL PUBLIC_ID A PARTIR DE UNA URL DE CLOUDINARY
const obtenerPublicId = (url) => {
    const coincidencia = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[^/.]+$/);

    return coincidencia ? coincidencia[1] : null;
};


// PUBLICAR UNA RESEÑA
const crearResena = async (req, res) => {
    let client;
    let transaccionIniciada = false;
    const imagenesSubidas = [];

    try {
        const { idLugar } = req.params;
        const { puntuacion, comentario } = req.body;
        const archivos = req.files || [];

        // Validar el identificador del lugar
        if (!esIdValido(idLugar)) {
            return res.status(400).json({
                mensaje: 'El ID del lugar no es válido'
            });
        }

        // Validar la puntuación
        const valorPuntuacion = Number(puntuacion);

        if (
            puntuacion === undefined ||
            puntuacion === null ||
            puntuacion === '' ||
            !Number.isInteger(valorPuntuacion) ||
            valorPuntuacion < 1 ||
            valorPuntuacion > 5
        ) {
            return res.status(400).json({
                mensaje: 'La puntuación debe ser un número entero entre 1 y 5'
            });
        }

        // Validar el comentario
        if (comentario !== undefined && comentario !== null) {
            if (typeof comentario !== 'string') {
                return res.status(400).json({
                    mensaje: 'El comentario debe ser un texto válido'
                });
            }

            if (comentario.length > 1000) {
                return res.status(400).json({
                    mensaje: 'El comentario no puede superar los 1000 caracteres'
                });
            }
        }

        client = await pool.connect();

        await client.query('BEGIN');
        transaccionIniciada = true;

        // Verificar que el lugar exista
        const lugar = await client.query(`
            SELECT id_lugar
            FROM lugar_turistico
            WHERE id_lugar = $1;
        `, [idLugar]);

        if (lugar.rows.length === 0) {
            await client.query('ROLLBACK');
            transaccionIniciada = false;

            return res.status(404).json({
                mensaje: 'Lugar turístico no encontrado'
            });
        }

        // Registrar la reseña
        const resultado = await client.query(`
            INSERT INTO resena (
                id_usuario,
                id_lugar,
                puntuacion,
                comentario
            )
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (id_usuario, id_lugar) DO NOTHING
            RETURNING *;
        `, [
            req.usuario.id,
            idLugar,
            valorPuntuacion,
            comentario?.trim() || null
        ]);

        if (resultado.rows.length === 0) {
            await client.query('ROLLBACK');
            transaccionIniciada = false;

            return res.status(409).json({
                mensaje: 'Ya publicaste una reseña para este lugar'
            });
        }

        const idResena = resultado.rows[0].id_resena;

        // SUBIR LAS IMÁGENES A CLOUDINARY Y GUARDAR SUS URL
        for (const archivo of archivos) {
            const imagen = await subirImagen(archivo);

            imagenesSubidas.push(imagen);

            await client.query(`
                INSERT INTO foto_resena (
                    id_resena,
                    url_foto
                )
                VALUES ($1, $2);
            `, [
                idResena,
                imagen.secure_url
            ]);
        }

        // REGISTRAR EL LUGAR COMO VISITADO
        await client.query(`
            INSERT INTO lugar_visitado (
                id_usuario,
                id_lugar
            )
            VALUES ($1, $2)
            ON CONFLICT (id_usuario, id_lugar) DO NOTHING;
        `, [req.usuario.id, idLugar]);

        await client.query('COMMIT');
        transaccionIniciada = false;

        // VERIFICAR MEDALLAS
        try {
            await verificarMedallasVisitas(req.usuario.id);
            await verificarMedallasResenas(req.usuario.id);
        } catch (error) {
            console.error('Error al verificar medallas:', error);
        }

        return res.status(201).json({
            mensaje: 'Reseña publicada correctamente',
            resena: {
                ...resultado.rows[0],
                imagenes: imagenesSubidas.map(imagen => ({
                    url_foto: imagen.secure_url
                }))
            }
        });

    } catch (error) {
        if (client && transaccionIniciada) {
            await client.query('ROLLBACK');
        }

        // Eliminar de Cloudinary las imágenes subidas si falló la operación
        for (const imagen of imagenesSubidas) {
            try {
                await cloudinary.uploader.destroy(imagen.public_id);
            } catch (errorCloudinary) {
                console.error('Error al eliminar imagen de Cloudinary:', errorCloudinary);
            }
        }

        console.error('Error al publicar reseña:', error);

        return res.status(500).json({
            mensaje: 'Error al publicar la reseña'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// CONSULTAR LAS RESEÑAS DE UN LUGAR
const obtenerResenasPorLugar = async (req, res) => {
    try {
        const { idLugar } = req.params;

        // Validar el identificador del lugar
        if (!esIdValido(idLugar)) {
            return res.status(400).json({
                mensaje: 'El ID del lugar no es válido'
            });
        }

        // Obtener el número de página
        const pagina = Number(req.query.pagina || 1);
        const limite = 5;

        if (!Number.isInteger(pagina) || pagina < 1) {
            return res.status(400).json({
                mensaje: 'El número de página no es válido'
            });
        }

        const offset = (pagina - 1) * limite;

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

        // Consultar las reseñas y sus imágenes
        const resultado = await pool.query(`
            SELECT
                r.id_resena,
                r.id_usuario,
                u.nombre AS usuario,
                r.puntuacion,
                r.comentario,
                r.fecha_creacion,
                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id_foto', f.id_foto,
                                'url_foto', f.url_foto
                            )
                        )
                        FROM foto_resena f
                        WHERE f.id_resena = r.id_resena
                    ),
                    '[]'::json
                ) AS imagenes
            FROM resena r
            INNER JOIN usuario u
                ON r.id_usuario = u.id_usuario
            WHERE r.id_lugar = $1
            ORDER BY r.fecha_creacion DESC
            LIMIT $2 OFFSET $3;
        `, [idLugar, limite, offset]);

        // Calcular la valoración promedio y cantidad total
        const promedio = await pool.query(`
            SELECT
                ROUND(AVG(puntuacion), 2) AS valoracion_promedio,
                COUNT(*) AS cantidad_resenas
            FROM resena
            WHERE id_lugar = $1;
        `, [idLugar]);

        const cantidadResenas = Number(
            promedio.rows[0].cantidad_resenas
        );

        const totalPaginas = Math.ceil(cantidadResenas / limite);

        return res.status(200).json({
            resenas: resultado.rows,
            valoracion: promedio.rows[0],
            paginacion: {
                paginaActual: pagina,
                limite,
                totalResenas: cantidadResenas,
                totalPaginas
            }
        });

    } catch (error) {
        console.error('Error al consultar reseñas:', error);

        return res.status(500).json({
            mensaje: 'Error al consultar las reseñas'
        });
    }
};


// CONSULTAR LAS RESEÑAS DEL USUARIO
const obtenerResenas = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                r.id_resena,
                r.id_lugar,
                lt.nombre AS lugar,
                r.puntuacion,
                r.comentario,
                r.fecha_creacion,
                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id_foto', f.id_foto,
                                'url_foto', f.url_foto
                            )
                        )
                        FROM foto_resena f
                        WHERE f.id_resena = r.id_resena
                    ),
                    '[]'::json
                ) AS imagenes
            FROM resena r
            INNER JOIN lugar_turistico lt
                ON r.id_lugar = lt.id_lugar
            WHERE r.id_usuario = $1
            ORDER BY r.fecha_creacion DESC;
        `, [req.usuario.id]);

        return res.status(200).json({
            resenas: resultado.rows
        });

    } catch (error) {
        console.error('Error al consultar reseñas del usuario:', error);

        return res.status(500).json({
            mensaje: 'Error al consultar tus reseñas'
        });
    }
};


// ELIMINAR UNA RESEÑA
const eliminarResena = async (req, res) => {
    let client;
    let transaccionIniciada = false;
    let imagenes = [];

    try {
        const { idResena } = req.params;

        // Validar el identificador de la reseña
        if (!esIdValido(idResena)) {
            return res.status(400).json({
                mensaje: 'El ID de la reseña no es válido'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');
        transaccionIniciada = true;

        // Verificar que la reseña pertenezca al usuario
        const resena = await client.query(`
            SELECT id_resena
            FROM resena
            WHERE id_resena = $1
              AND id_usuario = $2;
        `, [idResena, req.usuario.id]);

        if (resena.rows.length === 0) {
            await client.query('ROLLBACK');
            transaccionIniciada = false;

            return res.status(404).json({
                mensaje: 'Reseña no encontrada'
            });
        }

        // Obtener las URL de las imágenes
        const resultadoImagenes = await client.query(`
            SELECT url_foto
            FROM foto_resena
            WHERE id_resena = $1;
        `, [idResena]);

        imagenes = resultadoImagenes.rows;

        // Eliminar las fotos de la base de datos
        await client.query(`
            DELETE FROM foto_resena
            WHERE id_resena = $1;
        `, [idResena]);

        // Eliminar la reseña
        await client.query(`
            DELETE FROM resena
            WHERE id_resena = $1
              AND id_usuario = $2;
        `, [idResena, req.usuario.id]);

        await client.query('COMMIT');
        transaccionIniciada = false;

        // Eliminar las imágenes de Cloudinary
        for (const imagen of imagenes) {
            const publicId = obtenerPublicId(imagen.url_foto);

            if (publicId) {
                try {
                    await cloudinary.uploader.destroy(publicId);
                } catch (errorCloudinary) {
                    console.error('Error al eliminar imagen de Cloudinary:', errorCloudinary);
                }
            }
        }

        return res.status(200).json({
            mensaje: 'Reseña eliminada correctamente'
        });

    } catch (error) {
        if (client && transaccionIniciada) {
            await client.query('ROLLBACK');
        }

        console.error('Error al eliminar reseña:', error);

        return res.status(500).json({
            mensaje: 'Error al eliminar la reseña'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


module.exports = {
    crearResena,
    obtenerResenasPorLugar,
    obtenerResenas,
    eliminarResena
};

