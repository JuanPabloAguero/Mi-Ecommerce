// src/controllers/cartController.js
const cartService = require('../services/cartService');
const eventService = require('../services/eventService');

// Función auxiliar para emitir el evento WebSocket con el protocolo estandarizado
const notifyCartUpdate = (req) => {
  // Obtener el detalle actualizado del carrito y la cantidad total de unidades
  const { cartItems, total } = cartService.getCartDetail(req.session);
  const cartCount = cartService.getTotalQuantity(req.session);

  // Delegar la emisión al servicio de eventos pasando el tipo y el payload
  // Llega solo a los sockets de la sesión dueña del carrito, no a todos (como sería en el caso de broadcast)
  eventService.emitToSession(req.sessionID, 'cartUpdated', {
    cartCount,
    cartItems,
    total
  })
};

// Marca en sesión si la acción dejó el carrito vacío (tenía productos antes)
const flagIfEmptied = (req, countBefore) => {
  // Solo se activa si antes había al menos un producto y ahora quedó en 0
  if (countBefore > 0 && cartService.getTotalQuantity(req.session) === 0) {
    req.session.cartEmptied = true;
  }
};

const cartController = {
  // Ver carrito con detalle de productos y monto total
  showCart: (req, res) => {
    // Obtener los ítems del carrito y el total calculado desde la sesión
    const { cartItems, total } = cartService.getCartDetail(req.session);

    // Flash: se lee una sola vez y se elimina
    const showEmptyToast = Boolean(req.session.cartEmptied);
    delete req.session.cartEmptied;

    // Renderizar la vista del carrito junto con el indicador de notificación
    res.render('pages/cart', {
      title: 'Carrito de Compras',
      cartItems,
      total,
      showEmptyToast
    });
  },

  // Agregar producto al carrito
  add: (req, res) => {
    const { productId } = req.body;
    // Intentar agregar el producto a la sesión
    const added = cartService.addItem(req.session, productId);

    // Si se agregó correctamente, notificar el cambio por WebSocket
    if (added) {
      notifyCartUpdate(req);
    }

    // Volver a la página anterior o ir al carrito si no hay cabecera referer
    res.redirect(req.get('referer') || '/cart');
  },

  // Aumentar o disminuir la cantidad de un producto
  updateQuantity: (req, res) => {
    const { productId, action } = req.body;

    // Guardar la cantidad previa para detectar si la acción vacía el carrito
    const before = cartService.getTotalQuantity(req.session);

    // Actualizar la cantidad según la acción solicitada
    cartService.updateQuantity(req.session, productId, action);

    // Marcar la bandera si el carrito quedó vacío tras la actualización
    flagIfEmptied(req, before);

    // Notificar el cambio por WebSocket y recargar la vista del carrito
    notifyCartUpdate(req);
    res.redirect('/cart');
  },

  // Quitar ítem completo del carrito
  remove: (req, res) => {
    const { productId } = req.body;

    // Guardar la cantidad previa para detectar si al quitar el ítem queda vacío
    const before = cartService.getTotalQuantity(req.session);

    // Eliminar el producto del carrito en sesión
    cartService.removeItem(req.session, productId);

    // Marcar la bandera si el carrito quedó vacío
    flagIfEmptied(req, before);

    // Notificar el cambio por WebSocket y recargar la vista del carrito
    notifyCartUpdate(req);
    res.redirect('/cart');
  },

  // Vaciar todo el carrito
  clear: (req, res) => {
    // Guardar la cantidad previa para saber si el carrito tenía productos
    const before = cartService.getTotalQuantity(req.session);

    // Eliminar todos los productos del carrito en sesión
    cartService.clearCart(req.session);

    // Marcar la bandera si antes tenía al menos un producto
    flagIfEmptied(req, before);

    // Notificar el cambio por WebSocket y recargar la vista del carrito
    notifyCartUpdate(req);
    res.redirect('/cart');
  }
};

module.exports = cartController;
