const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const normalizeId = require('../middlewares/normalizeId');

// GET /products (muestra el catálogo de todos los productos)
router.get('/', productController.list);

// GET /products/:id (muestra el detalle de un producto)
router.get('/:id', normalizeId, productController.detail);

module.exports = router;
