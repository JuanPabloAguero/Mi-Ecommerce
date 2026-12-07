const checkoutController = {
  // Mostrar la página para finalizar la compra
  showCheckout: (req, res) => {
    // Renderizar la vista de checkout con el título correspondiente
    res.render('pages/checkout', { 
      title: 'Finalizar Compra' 
    });
  }
};

module.exports = checkoutController;
