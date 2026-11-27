-- Agregar coordenadas geográficas a provincias
ALTER TABLE provincia
ADD COLUMN latitud NUMERIC(10,7),
ADD COLUMN longitud NUMERIC(10,7);

-- Agregar coordenadas geográficas a localidades
ALTER TABLE localidad
ADD COLUMN latitud NUMERIC(10,7),
ADD COLUMN longitud NUMERIC(10,7);
