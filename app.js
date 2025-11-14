const express = require('express');
const path = require('path');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

// Capturar errores globales para debugging
process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err && err.stack ? err.stack : err);
});
process.on('unhandledRejection', (reason) => {
  console.error('unhandledRejection:', reason);
});

// LOG SIMPLE DE PETICIONES (útil para depurar rutas en blanco)
app.use((req, res, next) => {
  console.log(`[HTTP] ${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

// middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'cambia_esto_por_una_clave_segura',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));

// servir assets y vistas
app.use('/css', express.static(path.join(__dirname, 'public', 'css')));
app.use(express.static(path.join(__dirname, 'vistas')));

// montar router de usuarios (no dejar que un require roto detenga el servidor)
try {
  const usuariosRouter = require('./controladores/controlador_usuarios');
  app.use('/usuarios', usuariosRouter);
} catch (err) {
  console.error('Error al cargar controlador_usuarios:', err && err.stack ? err.stack : err);
  // continuar para que puedas ver logs en consola
}

// rutas mínimas
app.get('/alarmas', (req, res) => {
  if (!req.session || !req.session.usuario) return res.redirect('/usuarios/login');
  res.send(`<h1>Área de alarmas</h1><p>Bienvenido ${req.session.usuario.nombre || req.session.usuario.email}</p>`);
});
app.get('/', (req, res) => res.redirect('/usuarios/login'));

// Manejador de errores simple para ver cualquier fallo no capturado
app.use((err, req, res, next) => {
  console.error('ERROR GLOBAL:', err && err.stack ? err.stack : err);
  if (!res.headersSent) res.status(500).send('Error del servidor. Revisa la consola.');
});

// iniciar servidor
app.listen(PORT, (err) => {
  if (err) {
    console.error('Error al arrancar el servidor:', err);
    process.exit(1);
  }
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});