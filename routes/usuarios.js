const express = require('express');
const path = require('path');
// Defer loading of the MySQL-based user model until it's needed.
// Esto evita que `require('../db')` (y la conexión a MySQL) ocurra al iniciar la app
// cuando el proyecto se está usando exclusivamente con Firebase.
const { initAdmin, admin } = require('../firebase/admin');

const router = express.Router();

// Serve login/registro page (single page handles both)
router.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../vistas/vista_usuario.html'));
});

// Admin SDK is initialized in app.js; middleware verifyFirebase will also initialize on demand.

// Register endpoint: (Firebase-only)
router.post('/register', async (req, res) => {
  const { nombre, correo, contrasena } = req.body;
  if (!correo || !contrasena) return res.status(400).send('Faltan campos');
  try {
    if (!(admin && admin.apps && admin.apps.length)) return res.status(500).send('Admin SDK no configurado');
    const userRecord = await admin.auth().createUser({ email: correo, password: contrasena, displayName: nombre });
    return res.status(200).json({ message: 'Registro en Firebase exitoso', uid: userRecord.uid });
  } catch (err) {
    if (err && err.code === 'auth/email-already-exists') return res.status(400).send('El correo ya está registrado (Firebase)');
    console.error('Error registrar:', err);
    return res.status(500).send('Error al registrar');
  }
});



// Login endpoint: two modes
// 1) If client sends { idToken }, verify with Firebase and create a session without touching MySQL.
// 2) If client sends correo/contrasena, fall back to MySQL autenticar.
router.post('/login', async (req, res) => {
  const { correo, contrasena, idToken } = req.body;
  if (idToken) {
    // Verify token using Admin SDK if available
    try {
      if (!(admin && admin.apps && admin.apps.length)) {
        console.warn('Admin SDK no configurado, idToken no puede ser verificado.');
        return res.status(500).send('Admin SDK no configurado en el servidor');
      }
      const decoded = await admin.auth().verifyIdToken(idToken);
      // Save minimal user session (uid and email)
  req.session.user = { uid: decoded.uid, correo: decoded.email };
  return res.redirect('/alarmas');
    } catch (err) {
      console.error('Error verificando idToken:', err);
      return res.status(401).send('Token inválido');
    }
  }

  // Server no longer supports email/password sign-in on backend. Clients must
  // authenticate with Firebase client SDK and send idToken, or call /login-token.
  return res.status(400).send('Use Firebase client SDK to sign in and send idToken to this endpoint');
});

// Login with token-only endpoint (alternative): accepts Authorization: Bearer <idToken>
router.post('/login-token', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer (.+)$/);
  if (!match) return res.status(400).send('Falta Authorization Bearer token');
  const idToken = match[1];
  try {
    if (!(admin && admin.apps && admin.apps.length)) return res.status(500).send('Admin SDK no configurado');
    const decoded = await admin.auth().verifyIdToken(idToken);
  req.session.user = { uid: decoded.uid, correo: decoded.email };
  return res.redirect('/alarmas');
  } catch (err) {
    console.error('login-token error:', err);
    return res.status(401).send('Token inválido');
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).send('No se pudo cerrar sesión');
    res.clearCookie('connect.sid');
    res.send('Logout OK');
  });
});

module.exports = router;