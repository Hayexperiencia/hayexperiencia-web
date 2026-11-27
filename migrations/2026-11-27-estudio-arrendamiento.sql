-- Solicitudes de estudio de arrendamiento (sociedad arrendataria + coarrendatarios).
-- Migración aditiva: solo crea una tabla nueva. Aplicar ANTES de desplegar el código:
--   psql -h postgres-hayexperiencia -U postgres -d postgres -f migrations/2026-11-27-estudio-arrendamiento.sql
-- Reversa: DROP TABLE hei_estudios_arrendamiento;  (borra las solicitudes recibidas)
BEGIN;

CREATE TABLE IF NOT EXISTS hei_estudios_arrendamiento (
  id            bigserial PRIMARY KEY,
  codigo        varchar(24) NOT NULL UNIQUE,
  created_at    timestamptz NOT NULL DEFAULT now(),
  razon_social  varchar(200) NOT NULL,
  nit           varchar(40),
  email         varchar(200) NOT NULL,
  payload       jsonb NOT NULL,
  -- Evidencia de la aceptación electrónica de las autorizaciones
  autorizaciones_version varchar(20) NOT NULL,
  ip            varchar(64),
  user_agent    varchar(400),
  estado        varchar(20) NOT NULL DEFAULT 'recibida'
                CHECK (estado IN ('recibida','en_estudio','aprobada','rechazada','archivada')),
  notas         text
);

CREATE INDEX IF NOT EXISTS hei_estudios_arrendamiento_created_idx ON hei_estudios_arrendamiento (created_at DESC);

COMMIT;
