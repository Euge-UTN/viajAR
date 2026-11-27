-- AGREGAR IMAGENES A LOCALIDADES

ALTER TABLE localidad
ADD COLUMN IF NOT EXISTS imagen_url VARCHAR(500);

UPDATE localidad
SET imagen_url = '/images/localidades/daireaux.png'
WHERE nombre = 'Daireaux';

UPDATE localidad
SET imagen_url = '/images/localidades/trenque.png'
WHERE nombre = 'Trenque Lauquen';
