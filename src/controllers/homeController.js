const productService = require('../services/productService');
const categoryService = require('../services/categoryService');

const homeController = {
  // Mostrar la página de inicio con productos destacados y categorías
  index: (req, res) => {
    // Obtener hasta 5 productos sugeridos y los 10 más pedidos
    const suggestedProducts = productService.getSuggestedProducts(5);
    const mostOrderedProducts = productService.getMostOrderedProducts(10);
    // Obtener todas las categorías para mostrarlas en la portada
    const categories = categoryService.getAllCategories();
    
    // Renderizar la vista principal pasando los datos obtenidos
    res.render('pages/index', { 
      title: 'Inicio',
      suggestedProducts,
      mostOrderedProducts,
      categories
    });
  }
};

module.exports = homeController;
