// src/middlewares/apiProductId.js
const productService = require('../services/productService'); // Servicio de productos

// Middleware de API que valida :id y carga el producto en req.product
const apiProductId = (req, res, next) => {
  const id = Number(req.params.id); // Convertir parámetro de URL a número

  // Validar que sea un entero positivo
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El id debe ser un número entero válido' });
  }

  // Buscar el producto en la base de datos
  const product = productService.getProductById(id);
  if (!product) {
    return res.status(404).json({ error: 'Producto no encontrado' });
  }

  req.product = product; // Disponible para el controlador
  next(); // Continuar hacia la ruta
};

module.exports = apiProductId;
