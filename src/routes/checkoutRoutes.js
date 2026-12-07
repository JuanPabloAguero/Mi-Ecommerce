const express = require('express');
const router = express.Router();
const checkoutController = require('../controllers/checkoutController');

// GET /checkout (muestra el checkout)
router.get('/', checkoutController.showCheckout);

module.exports = router;
