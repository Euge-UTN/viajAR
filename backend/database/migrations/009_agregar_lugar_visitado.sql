-- Crear tabla para registrar los lugares visitados por cada usuario

CREATE TABLE lugar_visitado (
    id_usuario INTEGER NOT NULL,
    id_lugar INTEGER NOT NULL,
    fecha_visita TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_lugar_visitado
        PRIMARY KEY (id_usuario, id_lugar),

    CONSTRAINT fk_lugar_visitado_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario),

    CONSTRAINT fk_lugar_visitado_lugar
        FOREIGN KEY (id_lugar)
        REFERENCES lugar_turistico(id_lugar)
);
