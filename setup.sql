-- ============================================================
--  Soft Jobs — Setup base de datos
-- ============================================================

-- 1. Crear la base de datos
CREATE DATABASE softjobs;

-- 2. Conectarse a la base de datos
\c softjobs;

-- 3. Crear la tabla usuarios
CREATE TABLE usuarios (
  id        SERIAL        NOT NULL,
  email     VARCHAR(50)   NOT NULL  UNIQUE,
  password  VARCHAR(60)   NOT NULL,
  rol       VARCHAR(25)   NOT NULL,
  lenguage  VARCHAR(20)   NOT NULL,
  PRIMARY KEY (id)
);

-- 4. Verificar la tabla creada
SELECT * FROM usuarios;

-- ============================================================
-- Notas:
-- - El campo password tiene VARCHAR(60) para almacenar hashes bcrypt
-- - El email es UNIQUE para evitar usuarios duplicados
-- - Los usuarios se registran a través de la API (POST /usuarios)
-- ============================================================
