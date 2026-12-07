const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// GET /search (busca productos por nombre)
router.get('/', productController.search);

module.exports = router;
