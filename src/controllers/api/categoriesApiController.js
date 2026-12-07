// src/controllers/api/categoriesApiController.js
const categoryService = require('../../services/categoryService');
const eventService = require('../../services/eventService');

const categoriesApiController = {
  // GET /api/categories - Listar todas las categorías
  list: (req, res) => {
    // Devolver el listado completo de categorías
    res.status(200).json(categoryService.getAllCategories());
  },

  // GET /api/categories/:id - Obtener detalle de una categoría (validada por middleware)
  detail: (req, res) => {
    // Devolver la categoría cargada previamente en req.category
    res.status(200).json(req.category);
  },

  // POST /api/categories - Crear una nueva categoría
  create: (req, res) => {
    // Validar y crear la categoría en base de datos
    const { errors, duplicate, category } = categoryService.createCategory(req.body || {});

    // Cortar con 400 si fallan las validaciones de campos
    if (errors) {
      return res.status(400).json({ error: 'Datos inválidos', details: errors });
    }
    // Cortar con 409 si ya existe otra categoría con el mismo nombre
    if (duplicate) {
      return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    }

    // Emitir evento de actividad para el panel de administración
    eventService.emitAdminActivity({
      entity: 'category',
      action: 'created',
      message: `Categoría creada: "${category.name}" (#${category.id})`,
      actorId: req.user?.id ?? null
    });

    // Responder con 201 (Created) y la categoría recién creada
    res.status(201).json(category);
  },

  // PUT /api/categories/:id - Actualizar una categoría existente
  update: (req, res) => {
    // Actualizar la categoría usando el ID validado por el middleware
    const { errors, duplicate, category } = categoryService.updateCategory(
      req.category.id,
      req.body || {}
    );

    // Cortar con 400 si los datos enviados son inválidos
    if (errors) {
      return res.status(400).json({ error: 'Datos inválidos', details: errors });
    }
    // Cortar con 409 si el nuevo nombre ya pertenece a otra categoría
    if (duplicate) {
      return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    }

    // Notificar la actualización en el feed de actividad admin
    eventService.emitAdminActivity({
      entity: 'category',
      action: 'updated',
      message: `Categoría actualizada: "${category.name}" (#${category.id})`,
      actorId: req.user?.id ?? null
    });

    res.status(200).json(category);
  },

  // DELETE /api/categories/:id - Eliminar una categoría
  remove: (req, res) => {
    try {
      // Eliminar la categoría de la base de datos
      categoryService.deleteCategory(req.category.id);

      // Registrar la eliminación en el feed de actividad admin
      eventService.emitAdminActivity({
        entity: 'category',
        action: 'deleted',
        message: `Categoría eliminada: "${req.category.name}" (#${req.category.id})`,
        actorId: req.user?.id ?? null
      });

      res.status(200).json({ message: 'Categoría eliminada', category: req.category });
    } catch (error) {
      // La categoría todavía tiene productos asociados (clave foránea)
      if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        return res.status(409).json({
          error: 'No se puede eliminar: la categoría tiene productos asociados'
        });
      }
      throw error; // cualquier otro error → 500
    }
  }
};

module.exports = categoriesApiController;
