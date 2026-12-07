// src/routes/api/usersApiRoutes.js
const express = require('express');
const router = express.Router();
const usersApiController = require('../../controllers/api/usersApiController');
const apiUserId = require('../../middlewares/apiUserId');
const verifyToken = require('../../middlewares/verifyToken');
const requireAdmin = require('../../middlewares/requireAdmin');

// TODAS las rutas de usuarios (incluidos los GET) exigen token válido y rol administrador para no exponer correos ni roles públicamente
router.use(verifyToken, requireAdmin);

// GET /api/users (Obtener todos los usuarios)
router.get('/', usersApiController.list); // Protegida

// GET /api/users/:id (Obtener un usuario por ID)
router.get('/:id', apiUserId, usersApiController.detail); // Protegida

// POST /api/users (Crear un usuario)
router.post('/', usersApiController.create); // Protegida

// PUT /api/users/:id (Actualizar un usuario por ID)
router.put('/:id', apiUserId, usersApiController.update); // Protegida

// DELETE /api/users/:id (Eliminar un usuario por ID)
router.delete('/:id', apiUserId, usersApiController.remove); // Protegida

module.exports = router;
