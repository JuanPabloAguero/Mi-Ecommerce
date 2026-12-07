// src/middlewares/cartLocals.js
const cartService = require('../services/cartService');

// Middleware que expone la cantidad de ítems del carrito a las vistas EJS
const cartLocals = (req, res, next) => {
  // Solo los usuarios autenticados tienen carrito; si es anónimo, muestra 0
  res.locals.cartCount = req.user ? cartService.getTotalQuantity(req) : 0;
  next(); // Continuar hacia la ruta
};

module.exports = cartLocals;
