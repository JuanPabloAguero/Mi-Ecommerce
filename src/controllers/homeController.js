const productService = require('../services/productService');
const categoryService = require('../services/categoryService');

const homeController = {
  index: (req, res) => {
    const suggestedProducts = productService.getSuggestedProducts(5);
    const mostOrderedProducts = productService.getMostOrderedProducts(10);
    const categories = categoryService.getAllCategories();
    
    res.render('pages/index', { 
      title: 'Inicio',
      suggestedProducts,
      mostOrderedProducts,
      categories
    });
  }
};

module.exports = homeController;
