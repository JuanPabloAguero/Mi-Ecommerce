const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// GET /category/:category (muestra productos por categoría)
router.get('/:category', productController.category);

module.exports = router;
