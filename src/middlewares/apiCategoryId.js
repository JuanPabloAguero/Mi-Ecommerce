// src/middlewares/apiCategoryId.js
const categoryService = require('../services/categoryService'); // Servicio de categorías

// Middleware de API que valida :id y carga la categoría en req.category
const apiCategoryId = (req, res, next) => {
  const id = Number(req.params.id); // Convertir parámetro de URL a número

  // Validar que sea un entero positivo
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El id debe ser un número entero válido' });
  }

  // Buscar la categoría en la base de datos
  const category = categoryService.getCategoryById(id);
  if (!category) {
    return res.status(404).json({ error: 'Categoría no encontrada' });
  }

  req.category = category; // Disponible para el controlador
  next(); // Continuar hacia la ruta
};

module.exports = apiCategoryId;
