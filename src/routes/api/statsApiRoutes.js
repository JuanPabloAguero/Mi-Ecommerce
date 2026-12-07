// src/routes/api/statsApiRoutes.js
const express = require('express');
const router = express.Router();
const statsApiController = require('../../controllers/api/statsApiController');
const verifyToken = require('../../middlewares/verifyToken'); // Middleware de autenticación JWT

// GET /api/stats (Obtener estadísticas)
router.get('/', verifyToken, statsApiController.summary); // Solo requiere autenticación JWT

module.exports = router;
