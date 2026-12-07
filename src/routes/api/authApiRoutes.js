// src/routes/api/authApiRoutes.js
const express = require('express');
const router = express.Router();
const authApiController = require('../../controllers/api/authApiController');

// POST /api/auth/register (Registrar un nuevo usuario)
router.post('/register', authApiController.register); // Pública

// POST /api/auth/login (Iniciar sesión)
router.post('/login', authApiController.login); // Pública

module.exports = router;
