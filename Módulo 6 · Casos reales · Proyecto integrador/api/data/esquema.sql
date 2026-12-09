CREATE TABLE cooperativas (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre     VARCHAR(120) NOT NULL UNIQUE,
  localidad  VARCHAR(120),
  activa     BOOLEAN NOT NULL DEFAULT true,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE usuarios (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email           VARCHAR(254) NOT NULL UNIQUE,
  nombre          VARCHAR(120) NOT NULL,
  clave_hash      TEXT NOT NULL,
  rol             VARCHAR(20) NOT NULL
                  CHECK (rol IN ('cooperativa', 'comprador')),
  cooperativa_id  INTEGER REFERENCES cooperativas (id) ON DELETE RESTRICT,
  activo          BOOLEAN NOT NULL DEFAULT true,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT usuarios_email_minusculas CHECK (email = lower(email)),
  CONSTRAINT usuarios_rol_cooperativa
    CHECK ((rol = 'cooperativa') = (cooperativa_id IS NOT NULL))
);

CREATE TABLE sesiones (
  token_hash  CHAR(64) PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
  vence_en    TIMESTAMPTZ NOT NULL,
  CONSTRAINT sesiones_vencimiento CHECK (vence_en > creado_en)
);

CREATE INDEX sesiones_usuario_idx ON sesiones (usuario_id);

CREATE TABLE productos (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cooperativa_id  INTEGER NOT NULL REFERENCES cooperativas (id) ON DELETE RESTRICT,
  nombre          VARCHAR(120) NOT NULL,
  categoria       VARCHAR(60) NOT NULL,
  precio          NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
  stock           INTEGER NOT NULL CHECK (stock >= 0),
  activo          BOOLEAN NOT NULL DEFAULT true,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX productos_nombre_activo_idx
  ON productos (cooperativa_id, nombre) WHERE activo;

CREATE TABLE pedidos (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cooperativa_id  INTEGER NOT NULL REFERENCES cooperativas (id) ON DELETE RESTRICT,
  comprador_id    INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
  estado          VARCHAR(20) NOT NULL DEFAULT 'recibido'
                  CHECK (estado IN ('recibido', 'preparado', 'entregado')),
  total           NUMERIC(12,2) NOT NULL CHECK (total >= 0),
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX pedidos_cooperativa_idx ON pedidos (cooperativa_id, creado_en DESC);

CREATE INDEX pedidos_comprador_idx ON pedidos (comprador_id, creado_en DESC);

CREATE TABLE items_pedido (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id        INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  producto_id      INTEGER NOT NULL REFERENCES productos (id) ON DELETE RESTRICT,
  cantidad         INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario  NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0),
  subtotal         NUMERIC(12,2) NOT NULL,
  CONSTRAINT items_pedido_subtotal CHECK (subtotal = cantidad * precio_unitario),
  CONSTRAINT items_pedido_unico UNIQUE (pedido_id, producto_id)
);

CREATE INDEX items_pedido_producto_idx ON items_pedido (producto_id);
