// src/routes/api/categoriesApiRoutes.js
const express = require('express');
const router = express.Router();
const categoriesApiController = require('../../controllers/api/categoriesApiController');
const apiCategoryId = require('../../middlewares/apiCategoryId');
const verifyToken = require('../../middlewares/verifyToken');
const requireAdmin = require('../../middlewares/requireAdmin');

const adminOnly = [verifyToken, requireAdmin];

// GET /api/categories (Obtener todas las categorías)
router.get('/', categoriesApiController.list); // Pública

// GET /api/categories/:id (Obtener una categoría por ID)
router.get('/:id', apiCategoryId, categoriesApiController.detail); // Pública

// POST /api/categories (Crear una categoría)
router.post('/', adminOnly, categoriesApiController.create); // Protegida

// PUT /api/categories/:id (Actualizar una categoría por ID)
router.put('/:id', adminOnly, apiCategoryId, categoriesApiController.update); // Protegida

// DELETE /api/categories/:id (Eliminar una categoría por ID)
router.delete('/:id', adminOnly, apiCategoryId, categoriesApiController.remove); // Protegida

module.exports = router;
