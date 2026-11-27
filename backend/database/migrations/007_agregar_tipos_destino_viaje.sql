-- Permitir que un viaje tenga como destino una localidad, una provincia o un lugar turístico.

ALTER TABLE viaje
    ALTER COLUMN id_localidad DROP NOT NULL;

ALTER TABLE viaje
    ADD COLUMN id_provincia INTEGER,
    ADD COLUMN id_lugar INTEGER,
    ADD COLUMN tipo_destino VARCHAR(30) NOT NULL DEFAULT 'localidad';

-- Relaciones con provincia y lugar turístico.
ALTER TABLE viaje
    ADD CONSTRAINT fk_viaje_provincia
        FOREIGN KEY (id_provincia)
        REFERENCES provincia(id_provincia);

ALTER TABLE viaje
    ADD CONSTRAINT fk_viaje_lugar
        FOREIGN KEY (id_lugar)
        REFERENCES lugar_turistico(id_lugar);

-- Validar que cada viaje tenga un único tipo de destino.
ALTER TABLE viaje
    ADD CONSTRAINT chk_viaje_destino
    CHECK (
        (tipo_destino = 'localidad'
            AND id_localidad IS NOT NULL
            AND id_provincia IS NULL
            AND id_lugar IS NULL)
        OR
        (tipo_destino = 'provincia'
            AND id_localidad IS NULL
            AND id_provincia IS NOT NULL
            AND id_lugar IS NULL)
        OR
        (tipo_destino = 'lugar_turistico'
            AND id_localidad IS NULL
            AND id_provincia IS NULL
            AND id_lugar IS NOT NULL)
    );