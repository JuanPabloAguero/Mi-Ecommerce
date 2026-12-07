const express = require('express');
const router = express.Router();
const panelController = require('../controllers/panelController');

// GET /orders (muestra las órdenes)
router.get('/', panelController.showOrders);

module.exports = router;
