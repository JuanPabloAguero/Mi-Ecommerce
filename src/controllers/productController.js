const productService = require('../services/productService');
const categoryService = require('../services/categoryService');

const productController = {
  // Listar todos los productos con soporte de ordenamiento
  list: (req, res) => {
    // Leer el criterio de ordenamiento desde la query string (?sort=...)
    const { sort } = req.query;
    // Obtener todos los productos disponibles
    const allProducts = productService.getAllProducts();
    
    // Delegar el ordenamiento al servicio
    const products = productService.sortProductsByPrice(allProducts, sort);
    // Obtener las categorías para mostrar los filtros en la vista
    const categories = categoryService.getAllCategories();

    // Renderizar la vista pasando los productos, el orden actual y las categorías
    res.render('pages/products', {
      title: 'Todos los Productos',
      products,
      currentSort: sort || '',
      categories
    });
  },

  // Mostrar detalles de un producto específico
  detail: (req, res) => {
    // Tomar el producto ya validado por el middleware
    const product = req.product;
    // Buscar hasta 4 productos relacionados
    const relatedProducts = productService.getRelatedProducts(product, 4);

    // Renderizar la página de detalle del producto
    res.render('pages/product', { 
      title: product.name,
      product,
      relatedProducts
    });
  },

  // Mostrar productos de una categoría con soporte de ordenamiento por precio
  category: (req, res) => {
    // Obtener el nombre de la categoría desde la URL y el orden desde la query
    const { category } = req.params;
    const { sort } = req.query;
    // Filtrar los productos que pertenecen a la categoría solicitada
    const categoryProducts = productService.getProductsByCategory(category);
    // Aplicar el ordenamiento por precio si se indicó uno
    const products = productService.sortProductsByPrice(categoryProducts, sort);

    // Renderizar la vista de categoría manteniendo el orden seleccionado
    res.render('pages/category', {
      title: `Categoría: ${category}`,
      categoryName: category,
      products,
      currentSort: sort || ''
    });
  },

  // Buscar productos por término de búsqueda
  search: (req, res) => {
    // Obtener el término de búsqueda desde la query string (?query=...)
    const { query } = req.query;
    // Buscar productos que coincidan con el término ingresado
    const products = productService.searchProducts(query);

    // Renderizar los resultados (si no hay término, muestra un título genérico)
    res.render('pages/search', {
      title: query ? `Resultados para "${query}"` : 'Búsqueda de productos',
      products,
      query: query || ''
    });
  }
};

module.exports = productController;
