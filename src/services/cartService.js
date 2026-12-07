// src/services/cartService.js
const productService = require('./productService');

const cartService = {
  // Inicializar y obtener el array simple de la sesión [{ productId, quantity }]
  getCart: (session) => {
    if (!session || !session.cart) {
      if (session) session.cart = [];
      return [];
    }
    return session.cart;
  },

  // Obtener la cantidad total de ítems (para el badge del carrito en el header)
  getTotalQuantity: (reqOrSession) => {
    const session = reqOrSession.session || reqOrSession; // Acepta req o session directamente
    const cart = cartService.getCart(session);
    return cart.reduce((sum, item) => sum + item.quantity, 0); // Suma las cantidades de todos los ítems
  },

  // Obtener el detalle del carrito con precios y subtotales desde la DB
  getCartDetail: (session) => {
    const sessionCart = cartService.getCart(session);

    const cartItems = sessionCart
      .map(item => {
        // Obtener el producto real desde la DB (ignorar si ya no existe)
        const product = productService.getProductById(item.productId);
        if (!product) return null;

        return {
          ...product,
          quantity: item.quantity,
          subtotal: product.price * item.quantity
        };
      })
      .filter(item => item !== null); // Descarta productos que ya no existen en la DB

    // Calcular total acumulado con datos reales
    const total = cartItems.reduce((acc, item) => acc + item.subtotal, 0);

    return { cartItems, total };
  },

  // Agregar producto
  addItem: (session, productId) => {
    // Verificar que el producto exista y tenga stock disponible
    const product = productService.getProductById(productId);
    if (!product || product.stock <= 0) return false;

    cartService.getCart(session);

    // Buscar si el producto ya está en el carrito
    const existingIndex = session.cart.findIndex(item => Number(item.productId) === Number(productId));

    if (existingIndex !== -1) {
      // Sumar solo si no supera el stock disponible
      if (session.cart[existingIndex].quantity < product.stock) {
        session.cart[existingIndex].quantity += 1;
      }
    } else {
      session.cart.push({ productId: Number(productId), quantity: 1 });
    }

    return true;
  },

  // Modificar cantidad (increase / decrease)
  updateQuantity: (session, productId, action) => {
    const cart = cartService.getCart(session);
    const index = cart.findIndex(item => Number(item.productId) === Number(productId));

    if (index !== -1) {
      const product = productService.getProductById(productId);

      if (action === 'increase') {
        if (product && session.cart[index].quantity < product.stock) {
          session.cart[index].quantity += 1;
        }
      } else if (action === 'decrease') {
        session.cart[index].quantity -= 1;
        // Eliminar el ítem si la cantidad llega a 0
        if (session.cart[index].quantity <= 0) {
          session.cart.splice(index, 1);
        }
      }
    }
  },

  // Quitar producto
  removeItem: (session, productId) => {
    if (!session || !session.cart) return;
    // Conserva todos los ítems excepto el indicado
    session.cart = session.cart.filter(item => Number(item.productId) !== Number(productId));
  },

  // Vaciar carrito
  clearCart: (session) => {
    if (session) session.cart = [];
  }
};

module.exports = cartService;
