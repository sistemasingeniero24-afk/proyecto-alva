const express = require('express');
const controlador = require('../controladores/controlador_alarmas');
const router = express.Router();

router.use('/', controlador);

module.exports = router;
