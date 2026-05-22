// ============================================================
//  Soft Jobs - API REST con JWT (Desafío)
// ============================================================

const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Pool } = require("pg");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Conexión a PostgreSQL ────────────────────────────────────
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT),
});

// Verificar conexión
pool.connect((err, client, release) => {
  if (err) {
    console.error("❌ Error al conectar con PostgreSQL:", err.message);
  } else {
    console.log("✅ Conectado a PostgreSQL — base de datos 'softjobs'");
    release();
  }
});

// ─── Middleware de Reportes ───────────────────────────────────
// Requerimiento 2c: Reportar consultas recibidas (0.66 puntos)
const reporteMiddleware = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const metodo = req.method;
  const ruta = req.originalUrl;

  console.log(`[${timestamp}] ${metodo} ${ruta}`);
  next();
};

app.use(reporteMiddleware);

// ─── Middleware: Verificar Credenciales ───────────────────────
// Requerimiento 2a: Verificar existencia de credenciales (0.66 puntos)
const verificarCredenciales = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: "Email y password son requeridos",
    });
  }

  next();
};

// ─── Middleware: Verificar Token ──────────────────────────────
// Requerimiento 2b: Validar token JWT (0.66 puntos)
const verificarToken = (req, res, next) => {
  // Extraer token del header Authorization
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({
      error: "Token no proporcionado. Debe incluir el header Authorization",
    });
  }

  // El token viene en formato "Bearer TOKEN"
  const token = authorization.split("Bearer ")[1];

  if (!token) {
    return res.status(401).json({
      error: "Formato de token inválido. Use: Bearer TOKEN",
    });
  }

  try {
    // Verificar y decodificar token (Requerimiento 3: 3 puntos)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Guardar el email del usuario en req para usarlo después
    req.email = decoded.email;
    next();
  } catch (error) {
    console.error("Error al verificar token:", error.message);
    return res.status(401).json({
      error: "Token inválido o expirado",
    });
  }
};

// ─── Ruta POST /usuarios ──────────────────────────────────────
// Requerimiento 1: Registrar usuarios (1.5 puntos)
// Requerimiento 5: Encriptar contraseñas (3 puntos)
app.post("/usuarios", verificarCredenciales, async (req, res) => {
  const { email, password, rol, lenguage } = req.body;

  try {
    // Verificar si el usuario ya existe
    const usuarioExistente = await pool.query(
      "SELECT * FROM usuarios WHERE email = $1",
      [email]
    );

    if (usuarioExistente.rows.length > 0) {
      return res.status(409).json({
        error: "El usuario ya está registrado",
      });
    }

    // Encriptar la contraseña (Requerimiento 5: 3 puntos)
    const saltRounds = 10;
    const passwordEncriptada = await bcrypt.hash(password, saltRounds);

    // Insertar nuevo usuario
    const query = `
      INSERT INTO usuarios (email, password, rol, lenguage)
      VALUES ($1, $2, $3, $4)
      RETURNING id, email, rol, lenguage
    `;

    const values = [email, passwordEncriptada, rol, lenguage];
    const result = await pool.query(query, values);

    res.status(201).json({
      message: "Usuario registrado exitosamente",
      usuario: result.rows[0],
    });
  } catch (error) {
    console.error("Error en POST /usuarios:", error.message);
    res.status(500).json({
      error: "Error al registrar el usuario",
      detalle: error.message,
    });
  }
});

// ─── Ruta POST /login ─────────────────────────────────────────
// Requerimiento 3: Firmar token JWT (3 puntos)
app.post("/login", verificarCredenciales, async (req, res) => {
  const { email, password } = req.body;

  try {
    // Buscar usuario por email
    const query = "SELECT * FROM usuarios WHERE email = $1";
    const result = await pool.query(query, [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Credenciales incorrectas",
      });
    }

    const usuario = result.rows[0];

    // Verificar contraseña (Requerimiento 5: 3 puntos)
    const passwordValida = await bcrypt.compare(password, usuario.password);

    if (!passwordValida) {
      return res.status(401).json({
        error: "Credenciales incorrectas",
      });
    }

    // Generar token JWT (Requerimiento 3: 3 puntos)
    // El payload incluye el email del usuario
    const payload = {
      email: usuario.email,
      rol: usuario.rol,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.json({
      message: "Login exitoso",
      token,
    });
  } catch (error) {
    console.error("Error en POST /login:", error.message);
    res.status(500).json({
      error: "Error al iniciar sesión",
      detalle: error.message,
    });
  }
});

// ─── Ruta GET /usuarios ───────────────────────────────────────
// Requerimiento 1: Obtener usuario (1.5 puntos)
// Requerimiento 3: Decodificar token JWT (3 puntos)
app.get("/usuarios", verificarToken, async (req, res) => {
  try {
    // El email fue extraído del token en el middleware verificarToken
    const email = req.email;

    // Obtener datos del usuario (sin la contraseña)
    const query = `
      SELECT id, email, rol, lenguage
      FROM usuarios
      WHERE email = $1
    `;

    const result = await pool.query(query, [email]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Usuario no encontrado",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error en GET /usuarios:", error.message);
    res.status(500).json({
      error: "Error al obtener el usuario",
      detalle: error.message,
    });
  }
});

// ─── Ruta raíz ────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    message: "API Soft Jobs - Autenticación con JWT",
    endpoints: {
      registro: "POST /usuarios",
      login: "POST /login",
      perfil: "GET /usuarios (requiere token)",
    },
  });
});

// ─── Manejo de errores global ─────────────────────────────────
// Requerimiento 4: Capturar errores (0.5 puntos)
app.use((err, req, res, next) => {
  console.error("Error no capturado:", err.message);
  res.status(500).json({
    error: "Error interno del servidor",
    detalle: err.message,
  });
});

// ─── Inicio del servidor ──────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
