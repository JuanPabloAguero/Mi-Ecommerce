const express = require('express');
const router = express.Router();
const panelController = require('../controllers/panelController');

// GET /admin (muestra el panel de administración SSR)
router.get('/', panelController.showAdmin);

module.exports = router;
