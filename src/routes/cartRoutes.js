const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');

// GET /cart (muestra el carrito de compras)
router.get('/', cartController.showCart);

// POST /cart/add (agrega un producto al carrito)
router.post('/add', cartController.add);

// POST /cart/update (actualiza la cantidad de un producto en el carrito)
router.post('/update', cartController.updateQuantity);

// POST /cart/remove (remueve un producto del carrito)
router.post('/remove', cartController.remove);

// POST /cart/clear (limpia el carrito)
router.post('/clear', cartController.clear);

module.exports = router;
