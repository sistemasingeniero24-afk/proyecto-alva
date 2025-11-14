const express = require("express");
const path = require("path");
// Defer loading alarm model (and thus DB) until a request actually needs it.
// Esto evita errores de conexión si la app se usa únicamente con Firebase.

const router = express.Router();

// Small middleware to ensure req.session exists (extra safety)
router.use((req, res, next) => {
    if (!req.session) req.session = {};
    next();
});

router.get('/', (req, res) => {
    if (!(req.user || (req.session && req.session.user))) return res.redirect('/usuarios/login');
    res.sendFile(path.join(__dirname, '../vistas/vista_alarmas.html'));
});

router.post('/crear', async (req, res) => {
    const currentUser = req.user || (req.session && req.session.user);
    if (!currentUser) return res.redirect('/usuarios/login');
    const { medicina, fecha, hora } = req.body;
    const usuario_id = currentUser.id || currentUser.uid || currentUser.correo;
    try {
        const Alarma = require('../modelos/modelo_alarma');
        await Alarma.crear(usuario_id, medicina, fecha, hora);
        res.redirect('/alarmas');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error al crear alarma.');
    }
});

router.get('/listar', async (req, res) => {
    const currentUser = req.user || (req.session && req.session.user);
    if (!currentUser) return res.status(401).json({ error: 'No autorizado' });
    try {
        const Alarma = require('../modelos/modelo_alarma');
        const rows = await Alarma.listarPorUsuario(currentUser.id || currentUser.uid || currentUser.correo);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err });
    }
});

module.exports = router;
