// src/services/statsService.js
const productService = require('./productService');
const categoryService = require('./categoryService');
const userService = require('./userService');

const statsService = {
  // Devuelve un objeto con la cantidad total de productos, categorías y usuarios
  getGeneralStats: () => {
    return {
      totalProducts: productService.countProducts(),
      totalCategories: categoryService.countCategories(),
      totalUsers: userService.countUsers()
    };
  }
};

module.exports = statsService;
