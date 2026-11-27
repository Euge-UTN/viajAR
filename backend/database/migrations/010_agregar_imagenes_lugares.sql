ALTER TABLE lugar_turistico
ADD COLUMN IF NOT EXISTS imagen_url VARCHAR;

UPDATE lugar_turistico
SET imagen_url = '/images/lugares/bariloche.jpg'
WHERE id_lugar = 129;

UPDATE lugar_turistico
SET imagen_url = '/images/lugares/glaciar.jpg'
WHERE id_lugar = 130;

UPDATE lugar_turistico
SET imagen_url = '/images/lugares/cataratas.jpg'
WHERE id_lugar = 131;

UPDATE lugar_turistico
SET imagen_url = '/images/lugares/quebrada.jpg'
WHERE id_lugar = 132;