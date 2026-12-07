// src/routes/api/productsApiRoutes.js
const express = require('express');
const router = express.Router();
const productsApiController = require('../../controllers/api/productsApiController');
const apiProductId = require('../../middlewares/apiProductId');
const verifyToken = require('../../middlewares/verifyToken');
const requireAdmin = require('../../middlewares/requireAdmin');

// Cadena reutilizable para rutas protegidas y métodos que requieren autenticación y autorización
// Primero autentica con verifyToken (401), luego autoriza con requireAdmin (403)
const adminOnly = [verifyToken, requireAdmin];

// GET /api/products (Traer todos los productos)
router.get('/', productsApiController.list); // Pública

// GET /api/products/:id (Traer un producto por su ID)
router.get('/:id', apiProductId, productsApiController.detail); // Pública

// POST /api/products (Crear un nuevo producto)
router.post('/', adminOnly, productsApiController.create); // Protegida

// PUT /api/products/:id (Actualizar un producto por su ID)
router.put('/:id', adminOnly, apiProductId, productsApiController.update); // Protegida

// DELETE /api/products/:id (Eliminar un producto por su ID)
router.delete('/:id', adminOnly, apiProductId, productsApiController.remove); // Protegida

module.exports = router;
