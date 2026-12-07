// src/controllers/api/productsApiController.js
const productService = require('../../services/productService');
const eventService = require('../../services/eventService');

const productsApiController = {
  // GET /api/products - Listar todos los productos
  list: (req, res) => {
    // Devolver el catálogo completo en formato JSON
    res.status(200).json(productService.getAllProducts());
  },

  // GET /api/products/:id (el middleware ya validó id y existencia)
  detail: (req, res) => {
    // Devolver el producto previamente adjuntado a req.product
    res.status(200).json(req.product);
  },

  // POST /api/products - Crear un nuevo producto
  create: (req, res) => {
    // Validar datos y guardar el producto en la base de datos
    const { errors, product } = productService.createProduct(req.body || {});

    // Si hay errores de validación, responder con 400
    if (errors) {
      return res.status(400).json({ error: 'Datos inválidos', details: errors });
    }

    // Evento que informa al WebSocket que se ha creado un producto
    eventService.emitAdminActivity({
      entity: 'product',
      action: 'created',
      message: `Producto creado: "${product.name}" (#${product.id})`,
      actorId: req.user?.id ?? null
    });

    // Responder con 201 (Created) y el producto creado
    res.status(201).json(product);
  },

  // PUT /api/products/:id - Actualizar un producto existente
  update: (req, res) => {
    // Actualizar el producto existente (req.product) con los campos recibidos
    const { errors, product } = productService.updateProduct(req.product, req.body || {});

    // Si los datos son inválidos, devolver 400 con el detalle
    if (errors) {
      return res.status(400).json({ error: 'Datos inválidos', details: errors });
    }

    // Evento que informa al WebSocket que se ha actualizado un producto
    eventService.emitAdminActivity({
      entity: 'product',
      action: 'updated',
      message: `Producto actualizado: "${product.name}" (#${product.id})`,
      actorId: req.user?.id ?? null
    });

    res.status(200).json(product);
  },

  // DELETE /api/products/:id - Eliminar un producto
  remove: (req, res) => {
    try {
      // Eliminar el producto por su ID
      productService.deleteProduct(req.product.id);

      // Evento que informa al WebSocket que se ha eliminado un producto
      eventService.emitAdminActivity({
        entity: 'product',
        action: 'deleted',
        message: `Producto eliminado: "${req.product.name}" (#${req.product.id})`,
        actorId: req.user?.id ?? null
      });

      res.status(200).json({ message: 'Producto eliminado', id: req.product.id });
    } catch (error) {
      // Producto referenciado por order_items (clave foránea)
      if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        return res.status(409).json({
          error: 'No se puede eliminar: el producto está asociado a órdenes'
        });
      }
      throw error; // cualquier otro error → 500
    }
  }
};

module.exports = productsApiController;
