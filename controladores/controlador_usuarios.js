const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// Log sencillo para ver qué rutas llegan al router (ahora también muestra body y query)
router.use((req, res, next) => {
  console.log(`[controlador_usuarios] ${req.method} ${req.originalUrl} - body: ${JSON.stringify(req.body || {})} - query: ${JSON.stringify(req.query || {})}`);
  next();
});

// Manejo de preflight CORS (si tu frontend lo necesita)
router.options('/*', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return res.sendStatus(200);
});

// Cabeceras por defecto para desarrollo: CORS básico + CSP que permite CDN comunes y media.
// Ahora aplicamos CSP solo cuando el cliente acepta HTML para no añadir cabeceras innecesarias a respuestas API.
router.use((req, res, next) => {
  // CORS básico (se aplica a todas las rutas)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Aplicar CSP solo si el cliente acepta HTML (reduce warnings para APIs)
  if (req.accepts && req.accepts('html')) {
    // Content Security Policy: permitir bootstrap CDN, firebase/gstatic y fuentes de medios.
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://cdn.jsdelivr.net; " +
      "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; " +
      "connect-src *; img-src 'self' data:; " +
      "media-src 'self' data:;"
    );
  }

  next();
});

// Agregar parseo de body local al router para asegurar que req.body funcione
router.use(express.json());
router.use(express.urlencoded({ extended: true }));

// Ruta de comprobación (health-check)
router.get('/', (req, res) => {
  return res.json({ ok: true, message: 'controlador_usuarios activo', path: req.originalUrl });
});

// Ruta informativa /login. Acepta también idToken o email+password vía query para pruebas.
// Si el fichero de la vista existe lo servimos siempre (para navegación desde el navegador).
router.get('/login', async (req, res) => {
  try {
    const q = req.query || {};
    const idTokenFromQuery = q.idToken || q.token;
    const email = q.email;
    const password = q.password;

    // Si hay credenciales en query tratarlas como API (mantener compatibilidad)
    if (idTokenFromQuery) {
      return res.json({ ok: true, message: 'Token recibido vía GET (query) en backend', received: true });
    }

    if (email && password) {
      return res.json({
        ok: true,
        message: 'Login mediante email/password (GET) correcto (simulado)',
        user: { email },
        token: 'demo-token-get'
      });
    }

    // Intentamos servir la vista HTML si existe (esto garantiza que al abrir /usuarios/login desde el navegador
    // se entregue el HTML en lugar del JSON informativo).
    const htmlPath = path.join(__dirname, '..', 'vistas', 'vista_login.html');
    console.log(`[controlador_usuarios] GET /login -> intentando servir: ${htmlPath}`);

    if (fs.existsSync(htmlPath)) {
      // fijar tipo y enviar el archivo con handler de errores
      res.type('html');
      return res.sendFile(htmlPath, (err) => {
        if (err) {
          console.error('Error enviando vista_login.html:', err);
          // Si falla el sendFile, respondemos con mensaje claro.
          if (!res.headersSent) {
            return res.status(500).send('Error interno al servir la página de login.');
          }
        }
      });
    }

    // Si no existe el fichero, devolver JSON con mensaje claro (ayuda en debug)
    return res.status(500).json({
      ok: false,
      message: 'La vista de login no se encontró en el servidor. Revisa que c:\\laragon\\www\\proyecto-alarma-mysql\\vistas\\vista_login.html exista.',
      expectedPath: htmlPath
    });
  } catch (err) {
    console.error('Error en controlador_usuarios GET /login:', err);
    return res.status(500).json({ ok: false, message: 'Error interno en controlador_usuarios.' });
  }
});

// POST /login
// Acepta:
// - { idToken } en body (si usas Firebase) OR
// - { email, password } en body (login tradicional)
// Devuelve { ok: true, redirect: '/alarma' } en caso de éxito.
router.post('/login', async (req, res) => {
  try {
    const body = req.body || {};
    const idToken = body.idToken;
    const email = body.email;
    const password = body.password;

    if (idToken) {
      return res.json({ ok: true, message: 'Token recibido en backend', redirect: '/usuarios/alarmas' });
    }

    if (email && password) {
      console.log(`[controlador_usuarios] login with email: ${email}`);
      return res.json({
        ok: true,
        message: 'Autenticación correcta (simulada)',
        user: { email },
        redirect: '/usuarios/alarmas'
      });
    }

    return res.status(400).json({
      ok: false,
      message: 'Faltan credenciales. Envia idToken o email y password en el body (JSON).'
    });
  } catch (err) {
    console.error('Error en controlador_usuarios /login:', err);
    return res.status(500).json({ ok: false, message: 'Error interno en controlador_usuarios.' });
  }
});

// --- Inicio: estado y rutas de la alarma ---
let alarmaState = {
  armed: false,
  triggered: false,
  lastEvent: null // { type: 'trigger'|'arm'|'disarm'|'reset', at: ISOString, info: {} }
};

// Servir la vista de la alarma (navegador)
router.get('/alarma', (req, res) => {
  try {
    const htmlPath = path.join(__dirname, '..', 'vistas', 'vista_alarma.html');
    console.log(`[controlador_usuarios] GET /alarma -> intentando servir: ${htmlPath}`);
    if (fs.existsSync(htmlPath)) {
      res.type('html');
      return res.sendFile(htmlPath, (err) => {
        if (err) {
          console.error('Error enviando vista_alarma.html:', err);
          if (!res.headersSent) return res.status(500).send('Error interno al servir la página de alarma.');
        }
      });
    }
    return res.status(500).json({ ok: false, message: 'La vista de alarma no se encontró en el servidor.', expectedPath: htmlPath });
  } catch (err) {
    console.error('Error GET /alarma:', err);
    return res.status(500).json({ ok: false, message: 'Error interno.' });
  }
});

// API: obtener estado
router.get('/alarma/status', (req, res) => {
  return res.json({ ok: true, state: alarmaState });
});

// API: armar/desarmar
router.post('/alarma/toggle', (req, res) => {
  alarmaState.armed = !alarmaState.armed;
  if (!alarmaState.armed) {
    // al desarmar limpiar trigger
    alarmaState.triggered = false;
  }
  alarmaState.lastEvent = { type: alarmaState.armed ? 'arm' : 'disarm', at: new Date().toISOString() };
  console.log('[controlador_usuarios] alarma toggle ->', alarmaState);
  return res.json({ ok: true, state: alarmaState });
});

// API: simular disparo
router.post('/alarma/trigger', (req, res) => {
  if (!alarmaState.armed) {
    return res.status(400).json({ ok:false, message: 'La alarma no está armada.' });
  }
  alarmaState.triggered = true;
  alarmaState.lastEvent = { type: 'trigger', at: new Date().toISOString(), info: req.body || {} };
  console.log('[controlador_usuarios] alarma triggered ->', alarmaState);
  return res.json({ ok: true, state: alarmaState });
});

// API: resetear disparo
router.post('/alarma/reset', (req, res) => {
  alarmaState.triggered = false;
  alarmaState.lastEvent = { type: 'reset', at: new Date().toISOString() };
  console.log('[controlador_usuarios] alarma reset ->', alarmaState);
  return res.json({ ok: true, state: alarmaState });
});
// --- Fin: estado y rutas de la alarma ---

// --- Inicio: almacenamiento simple de alarmas (en memoria) y rutas relacionadas ---
let alarmas = []; // { id, medicina, fecha, hora, at ISOString, createdAt }

const DATA_DIR = path.join(__dirname, '..', 'data');
const ALARMAS_FILE = path.join(DATA_DIR, 'alarmas.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function saveAlarmasToFile() {
  try {
    ensureDataDir();
    fs.writeFileSync(ALARMAS_FILE, JSON.stringify(alarmas, null, 2), 'utf8');
  } catch (err) {
    console.error('[controlador_usuarios] Error guardando alarmas en disco:', err);
  }
}

function loadAlarmasFromFile() {
  try {
    ensureDataDir();
    if (fs.existsSync(ALARMAS_FILE)) {
      const raw = fs.readFileSync(ALARMAS_FILE, 'utf8');
      alarmas = JSON.parse(raw) || [];
    } else {
      alarmas = [];
      saveAlarmasToFile();
    }
  } catch (err) {
    console.error('[controlador_usuarios] Error cargando alarmas desde disco:', err);
    alarmas = [];
  }
}

// Cargar alarmas desde disco al iniciar
loadAlarmasFromFile();

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}

// Servir la vista de gestión de alarmas
router.get('/alarmas', (req, res) => {
  try {
    const htmlPath = path.join(__dirname, '..', 'vistas', 'vista_alarmas.html');
    console.log(`[controlador_usuarios] GET /alarmas -> intentar servir ${htmlPath}`);
    if (fs.existsSync(htmlPath)) {
      res.type('html');
      return res.sendFile(htmlPath, (err) => {
        if (err) {
          console.error('Error enviando vista_alarmas.html:', err);
          if (!res.headersSent) return res.status(500).send('Error interno al servir la página de alarmas.');
        }
      });
    }
    return res.status(500).send('Vista de alarmas no encontrada.');
  } catch (err) {
    console.error('Error GET /alarmas:', err);
    return res.status(500).send('Error interno.');
  }
});

// helper para extraer userId (UID) del request
function getRequestUserId(req) {
  // Prioridad: header X-User-Id, body.userId, query.userId
  return (req.get && (req.get('x-user-id') || req.get('X-User-Id'))) || (req.body && req.body.userId) || (req.query && req.query.userId) || null;
}

// <-- nuevo helper: extraer email del request -->
function getRequestUserEmail(req) {
  // Prioridad: header X-User-Email, body.userEmail, query.userEmail
  return (req.get && (req.get('x-user-email') || req.get('X-User-Email'))) || (req.body && req.body.userEmail) || (req.query && req.query.userEmail) || null;
}

// Crear una alarma (acepta JSON o form-urlencoded)
// ahora requiere userId (UID) en body (o header) para asignar la alarma al usuario.
// si userId no está presente, se acepta userEmail y se guarda en la alarma para filtrar luego.
router.post('/alarmas/crear', (req, res) => {
  try {
    const body = req.body || {};
    const userId = getRequestUserId(req);
    const userEmail = getRequestUserEmail(req); // <-- nuevo
    if (!userId && !userEmail) return res.status(401).json({ ok:false, message: 'Falta userId o userEmail (autenticación requerida).' });

    const medicina = (body.medicina || body.medicine || '').trim();
    const fecha = body.fecha; // YYYY-MM-DD
    const hora = body.hora;   // HH:MM

    if (!medicina || !fecha || !hora) {
      return res.status(400).json({ ok: false, message: 'Faltan campos: medicina, fecha, hora.' });
    }

    // Combinar fecha y hora en ISO
    const at = new Date(`${fecha}T${hora}:00`);
    if (isNaN(at.getTime())) {
      return res.status(400).json({ ok: false, message: 'Fecha/hora inválida.' });
    }

    const nueva = {
      id: makeId(),
      userId: userId || null,        // <-- asociada al usuario (si se tiene UID)
      userEmail: userEmail || null,  // <-- guardamos email si se proporciona
      medicina,
      fecha,
      hora,
      at: at.toISOString(),
      createdAt: new Date().toISOString()
    };
    alarmas.push(nueva);

    // Persistir en disco
    saveAlarmasToFile();

    console.log('[controlador_usuarios] alarma creada:', nueva);
    return res.json({ ok: true, alarma: nueva });
  } catch (err) {
    console.error('Error POST /alarmas/crear:', err);
    return res.status(500).json({ ok: false, message: 'Error interno creando alarma.' });
  }
});

// Listar alarmas
// Ahora filtra por userId (si no se proporciona usa userEmail). Si no hay ninguno devuelve [].
router.get('/alarmas/list', (req, res) => {
  const userId = getRequestUserId(req);
  const userEmail = getRequestUserEmail(req);
  if (!userId && !userEmail) return res.json({ ok: true, alarmas: [] });

  const userAlarms = alarmas.filter(a => {
    if (userId && a.userId) return a.userId === userId;
    if (userEmail && a.userEmail) return a.userEmail.toLowerCase() === String(userEmail).toLowerCase();
    return false;
  });
  return res.json({ ok: true, alarmas: userAlarms });
});

// Historial persistido (misma data que alarmas, por usuario)
router.get('/alarmas/history', (req, res) => {
  const userId = getRequestUserId(req);
  const userEmail = getRequestUserEmail(req);
  if (!userId && !userEmail) return res.json({ ok: true, history: [] });

  const hist = alarmas
    .filter(a => {
      if (userId && a.userId) return a.userId === userId;
      if (userEmail && a.userEmail) return a.userEmail.toLowerCase() === String(userEmail).toLowerCase();
      return false;
    })
    .slice()
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  return res.json({ ok: true, history: hist });
});

// Eliminar alarma por id (solo si pertenece al userId/email que solicita)
router.post('/alarmas/delete', (req, res) => {
  try {
    const id = (req.body && req.body.id) || req.query.id;
    const userId = getRequestUserId(req);
    const userEmail = getRequestUserEmail(req);
    if (!userId && !userEmail) return res.status(401).json({ ok:false, message: 'Falta userId o userEmail (autenticación requerida).' });
    if (!id) return res.status(400).json({ ok:false, message: 'Falta id' });

    const before = alarmas.length;
    alarmas = alarmas.filter(a => {
      // mantén si no coincide, elimina solo cuando id coincide y pertenece al usuario
      if (a.id !== id) return true;
      // a.id === id -> eliminar solo si pertenece
      if (userId && a.userId) return !(a.userId === userId); // true = keep, false = remove
      if (userEmail && a.userEmail) return !(a.userEmail.toLowerCase() === String(userEmail).toLowerCase());
      return true;
    });

    // Persistir en disco tras eliminar
    saveAlarmasToFile();

    // responder con la lista filtrada del usuario
    const remaining = alarmas.filter(a => {
      if (userId && a.userId) return a.userId === userId;
      if (userEmail && a.userEmail) return a.userEmail.toLowerCase() === String(userEmail).toLowerCase();
      return false;
    });

    return res.json({ ok: true, removed: before - alarmas.length, alarmas: remaining });
  } catch (err) {
    console.error('Error POST /alarmas/delete:', err);
    return res.status(500).json({ ok:false, message: 'Error interno' });
  }
});

// Servir archivo de sonido: disponible en la ruta /usuarios/sonido/alarma.wav
// Busca el fichero en public/sonido/alarma.wav o vistas/sonido/alarma.wav
router.get('/sonido/alarma.wav', (req, res) => {
  try {
    const candidates = [
      path.join(__dirname, '..', 'public', 'sonido', 'alarma.wav'),
      path.join(__dirname, '..', 'vistas', 'sonido', 'alarma.wav'),
      path.join(__dirname, '..', 'vistas', 'alarma.wav'), // fallback por si está en otra ubicación
    ];
    let found = null;
    for (const p of candidates) {
      if (fs.existsSync(p)) { found = p; break; }
    }
    if (!found) {
      console.warn('[controlador_usuarios] /sonido/alarma.wav no encontrado en candidatos:', candidates);
      return res.status(404).send('Archivo de sonido no encontrado en el servidor.');
    }
    // sendFile establece Content-Type apropiado automáticamente
    return res.sendFile(found, (err) => {
      if (err) {
        console.error('Error enviando alarma.wav:', err);
        if (!res.headersSent) res.status(500).send('Error interno al servir el archivo de sonido.');
      }
    });
  } catch (err) {
    console.error('Error GET /sonido/alarma.wav:', err);
    return res.status(500).send('Error interno.');
  }
});

// --- Inserta la ruta de registro ANTES del catch-all ---
// Servir la vista de registro (navegador)
router.get('/registro', (req, res) => {
  try {
    const htmlPath = path.join(__dirname, '..', 'vistas', 'vista_registro.html');
    console.log(`[controlador_usuarios] GET /registro -> intentando servir: ${htmlPath}`);
    if (fs.existsSync(htmlPath)) {
      res.type('html');
      return res.sendFile(htmlPath, (err) => {
        if (err) {
          console.error('Error enviando vista_registro.html:', err);
          if (!res.headersSent) return res.status(500).send('Error interno al servir la página de registro.');
        }
      });
    }
    return res.status(500).json({
      ok: false,
      message: 'La vista de registro no se encontró en el servidor.',
      expectedPath: htmlPath
    });
  } catch (err) {
    console.error('Error GET /registro:', err);
    return res.status(500).json({ ok: false, message: 'Error interno.' });
  }
});

// --- Asegúrate de que el catch-all esté AL FINAL del archivo ---
// (Si ya existe uno más arriba, elimínalo y deja sólo éste al final)
router.all('*', (req, res) => {
  return res.status(404).json({
    ok: false,
    message: 'Ruta no encontrada en controlador_usuarios. Verifica la ruta y el montaje del router en app.js.',
    method: req.method,
    path: req.originalUrl
  });
});

module.exports = router;