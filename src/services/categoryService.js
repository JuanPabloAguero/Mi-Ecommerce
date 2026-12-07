// src/services/categoryService.js
const categoryModel = require('../models/categoryModel');

const categoryService = {
  // Obtener todas las categorías
  getAllCategories: () => categoryModel.findAll(),

  // Obtener una categoría por ID
  getCategoryById: (id) => categoryModel.findById(id),

  // Validar datos de la categoría (devuelve array de errores)
  validateCategoryData: (data = {}) => {
    const errors = [];

    if (typeof data.name !== 'string' || data.name.trim() === '') {
      errors.push('name es obligatorio y debe ser un texto');
    } else if (data.name.trim().length > 50) {
      errors.push('name no puede superar los 50 caracteres');
    }

    return errors;
  },

  // Crear categoría validando datos y duplicados
  createCategory: (data = {}) => {
    const errors = categoryService.validateCategoryData(data);
    if (errors.length > 0) return { errors };

    const name = data.name.trim();
    if (categoryModel.findByName(name)) return { duplicate: true };

    return { category: categoryModel.create(name) };
  },

  // Actualizar categoría validando datos y duplicados
  updateCategory: (id, data = {}) => {
    const errors = categoryService.validateCategoryData(data);
    if (errors.length > 0) return { errors };

    const name = data.name.trim();
    const sameName = categoryModel.findByName(name);
    if (sameName && sameName.id !== id) return { duplicate: true }; // si existe una categoria con el mismo nombre y no es la misma categoria que se esta actualizando, devuelve duplicado

    return { category: categoryModel.update(id, name) };
  },

  // Eliminar una categoría por ID
  deleteCategory: (id) => categoryModel.remove(id),

  // Cantidad total de categorías
  countCategories: () => categoryModel.count(),
};

module.exports = categoryService;
