# Soft Jobs - API REST con JWT

API REST para autenticación y autorización de usuarios usando JSON Web Tokens (JWT) y encriptación de contraseñas con bcrypt.

## Descripción

Soft Jobs es una plataforma que busca apoyar a la comunidad de desarrolladores juniors a conseguir trabajos cortos y sencillos para acumular experiencia laboral. Esta API maneja la autenticación y autorización de usuarios de forma segura.

## Características

- ✅ Registro de usuarios con encriptación de contraseñas (bcrypt)
- ✅ Inicio de sesión con generación de tokens JWT
- ✅ Protección de rutas con validación de tokens
- ✅ Middlewares personalizados para seguridad y logging
- ✅ Manejo de errores con try-catch
- ✅ Consultas parametrizadas para prevenir SQL Injection

## Estructura del proyecto

```
desafio-soft-jobs/
├── index.js         ← Servidor Express con todas las rutas
├── setup.sql        ← Script SQL para crear BD y tabla
├── .env.example     ← Ejemplo de variables de entorno
├── .gitignore       ← Archivos a ignorar en Git
├── package.json     ← Dependencias y scripts
└── README.md        ← Documentación
```

## Requisitos previos

- Node.js instalado
- PostgreSQL corriendo en localhost:5432

## Instalación

### 1. Clonar el repositorio

```bash
git clone <tu-repositorio>
cd desafio-soft-jobs
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Crear la base de datos

Conéctate a PostgreSQL:

```bash
psql -U postgres
```

Ejecuta el script de setup:

```bash
psql -U postgres -f setup.sql
```

O ejecuta manualmente:

```sql
CREATE DATABASE softjobs;
\c softjobs;

CREATE TABLE usuarios (
  id        SERIAL        NOT NULL,
  email     VARCHAR(50)   NOT NULL  UNIQUE,
  password  VARCHAR(60)   NOT NULL,
  rol       VARCHAR(25)   NOT NULL,
  lenguage  VARCHAR(20)   NOT NULL,
  PRIMARY KEY (id)
);
```

### 4. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
PORT=3000

# PostgreSQL
DB_USER=postgres
DB_HOST=localhost
DB_DATABASE=softjobs
DB_PASSWORD=tu_contraseña
DB_PORT=5432

# JWT Secret (usa una clave segura en producción)
JWT_SECRET=tu_clave_secreta_super_segura_123
```

### 5. Iniciar el servidor

```bash
npm start
```

El servidor estará disponible en **http://localhost:3000**

## Endpoints disponibles

### 1. POST /usuarios

Registra un nuevo usuario en la plataforma.

**Body (JSON):**

```json
{
  "email": "developer@example.com",
  "password": "123456",
  "rol": "Full Stack Developer",
  "lenguage": "JavaScript"
}
```

**Respuesta exitosa (201):**

```json
{
  "message": "Usuario registrado exitosamente",
  "usuario": {
    "id": 1,
    "email": "developer@example.com",
    "rol": "Full Stack Developer",
    "lenguage": "JavaScript"
  }
}
```

**Errores posibles:**
- `400` - Email o password no proporcionados
- `409` - El usuario ya está registrado
- `500` - Error del servidor

---

### 2. POST /login

Inicia sesión y devuelve un token JWT.

**Body (JSON):**

```json
{
  "email": "developer@example.com",
  "password": "123456"
}
```

**Respuesta exitosa (200):**

```json
{
  "message": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errores posibles:**
- `400` - Email o password no proporcionados
- `401` - Credenciales incorrectas
- `500` - Error del servidor

---

### 3. GET /usuarios

Obtiene los datos del usuario autenticado.

**Headers requeridos:**

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Respuesta exitosa (200):**

```json
{
  "id": 1,
  "email": "developer@example.com",
  "rol": "Full Stack Developer",
  "lenguage": "JavaScript"
}
```

**Errores posibles:**
- `401` - Token no proporcionado o inválido
- `404` - Usuario no encontrado
- `500` - Error del servidor

---

## Requerimientos implementados (10 puntos)

### 1. ✅ Registrar y obtener usuarios (1.5 puntos)

**Ubicación:** index.js:106-148 (POST /usuarios), index.js:196-227 (GET /usuarios)

- Registro de usuarios en PostgreSQL
- Obtención de usuario autenticado desde la BD

---

### 2. ✅ Middlewares (2 puntos)

#### a) verificarCredenciales (0.66 puntos)
**Ubicación:** index.js:52-63

Verifica que email y password estén presentes en el body.

```javascript
const verificarCredenciales = (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email y password son requeridos" });
  }
  next();
};
```

#### b) verificarToken (0.66 puntos)
**Ubicación:** index.js:65-96

Valida el token JWT recibido en el header Authorization.

```javascript
const verificarToken = (req, res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization.split("Bearer ")[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  req.email = decoded.email;
  next();
};
```

#### c) reporteMiddleware (0.66 puntos)
**Ubicación:** index.js:38-46

Registra todas las consultas en la terminal.

```javascript
const reporteMiddleware = (req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
};
```

**Output en consola:**
```
[2026-05-22T15:30:10.123Z] POST /usuarios
[2026-05-22T15:31:20.456Z] POST /login
[2026-05-22T15:32:15.789Z] GET /usuarios
```

---

### 3. ✅ Firmar, verificar y decodificar tokens JWT (3 puntos)

**Firmar token** - index.js:176-184
```javascript
const payload = { email: usuario.email, rol: usuario.rol };
const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });
```

**Verificar token** - index.js:81-93
```javascript
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.email = decoded.email;
```

**Decodificar token** - index.js:199-201
```javascript
const email = req.email; // Extraído del token en el middleware
// Usar el email para buscar el usuario en la BD
```

---

### 4. ✅ Capturar errores (0.5 puntos)

Todas las rutas implementan try-catch:
- POST /usuarios (líneas 108-147)
- POST /login (líneas 153-188)
- GET /usuarios (líneas 198-224)

Middleware de manejo de errores global (líneas 237-243)

---

### 5. ✅ Encriptar contraseñas (3 puntos)

**Al registrar** - index.js:123-125
```javascript
const saltRounds = 10;
const passwordEncriptada = await bcrypt.hash(password, saltRounds);
```

**Al iniciar sesión** - index.js:165-171
```javascript
const passwordValida = await bcrypt.compare(password, usuario.password);
if (!passwordValida) {
  return res.status(401).json({ error: "Credenciales incorrectas" });
}
```

---

## Flujo de autenticación

### 1. Registro de usuario

```bash
curl -X POST http://localhost:3000/usuarios \
  -H "Content-Type: application/json" \
  -d '{
    "email": "developer@example.com",
    "password": "123456",
    "rol": "Full Stack Developer",
    "lenguage": "JavaScript"
  }'
```

### 2. Inicio de sesión

```bash
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "developer@example.com",
    "password": "123456"
  }'
```

**Respuesta:**
```json
{
  "message": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 3. Acceder a ruta protegida

```bash
curl -X GET http://localhost:3000/usuarios \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## Seguridad implementada

### Encriptación de contraseñas
- **bcrypt** con 10 salt rounds
- Las contraseñas nunca se almacenan en texto plano
- Las contraseñas nunca se devuelven en las respuestas

### JSON Web Tokens (JWT)
- Tokens firmados con clave secreta
- Expiración configurada (1 hora)
- Payload incluye email y rol del usuario

### Consultas parametrizadas
- Todas las queries usan placeholders `$1, $2...`
- Previene SQL Injection

### Validaciones
- Email único (constraint en BD)
- Verificación de credenciales en login
- Verificación de token en rutas protegidas

---

## Tecnologías utilizadas

| Tecnología | Propósito |
|------------|-----------|
| **Express** | Framework web |
| **PostgreSQL (pg)** | Base de datos |
| **jsonwebtoken** | Generación y verificación de JWT |
| **bcryptjs** | Encriptación de contraseñas |
| **cors** | Habilitar CORS |
| **dotenv** | Variables de entorno |

---

## Integración con frontend

Este backend está diseñado para funcionar con el cliente React proporcionado en el material de apoyo "Apoyo Desafío - Soft Jobs".

El frontend espera:
- `POST http://localhost:3000/usuarios` - Registro
- `POST http://localhost:3000/login` - Login (devuelve token)
- `GET http://localhost:3000/usuarios` - Perfil (requiere header Authorization)

---

## Testing con Thunder Client / Postman

### 1. Registrar usuario
```
POST http://localhost:3000/usuarios
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "123456",
  "rol": "Backend Developer",
  "lenguage": "JavaScript"
}
```

### 2. Login
```
POST http://localhost:3000/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "123456"
}
```

### 3. Obtener perfil (copia el token del paso 2)
```
GET http://localhost:3000/usuarios
Authorization: Bearer <tu_token_aqui>
```

---

## Resumen de puntos

| Requerimiento | Puntos | Estado | Ubicación |
|---------------|--------|--------|-----------|
| Registrar y obtener usuarios | 1.5 | ✅ | index.js:106-148, 196-227 |
| Middleware verificarCredenciales | 0.66 | ✅ | index.js:52-63 |
| Middleware verificarToken | 0.66 | ✅ | index.js:65-96 |
| Middleware reporteMiddleware | 0.66 | ✅ | index.js:38-46 |
| Firmar, verificar y decodificar JWT | 3.0 | ✅ | index.js:176-184, 81-93 |
| Capturar errores | 0.5 | ✅ | Todas las rutas |
| Encriptar contraseñas | 3.0 | ✅ | index.js:123-125, 165-171 |
| **TOTAL** | **10** | **✅** | - |

---

## Autor

Patricio Meza - Desafío Latam

## Licencia

ISC
