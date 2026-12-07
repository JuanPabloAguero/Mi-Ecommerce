const panelController = {
  // Mostrar la vista con el historial de pedidos del usuario
  showOrders: (req, res) => res.render('pages/orders', { title: 'Mis Pedidos' }),
  // Mostrar el panel de administración
  showAdmin: (req, res) => res.render('pages/admin', { title: 'Administración' })
};

module.exports = panelController;
