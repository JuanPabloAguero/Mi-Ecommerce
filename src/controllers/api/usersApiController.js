// src/controllers/api/usersApiController.js
const userService = require('../../services/userService');
const eventService = require('../../services/eventService');

const usersApiController = {
  // GET /api/users - Lista todos los usuarios (sin password_hash)
  list: (req, res) => {
    res.status(200).json(userService.getAllUsers());
  },

  // GET /api/users/:id - Devuelve el usuario cargado previamente por apiUserId
  detail: (req, res) => {
    res.status(200).json(req.targetUser);
  },

  // POST /api/users - Crea un usuario (consumer o admin) desde el dashboard
  create: async (req, res) => {
    try {
      const user = await userService.createUser(req.body || {});

      eventService.emitAdminActivity({
        entity: 'user',
        action: 'created',
        message: `Usuario creado: "${user.name}" (#${user.id})`,
        actorId: req.user?.id ?? null
      });

      return res.status(201).json(user);
    } catch (error) {
      if (error.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ error: 'Datos inválidos', details: error.details });
      }
      if (error.code === 'EMAIL_ALREADY_EXISTS') {
        return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
      }
      throw error; // → apiErrorHandler.serverError (500)
    }
  },

  // PUT /api/users/:id - Modifica nombre, correo y rol de un usuario existente
  update: (req, res) => {
    try {
      const user = userService.updateUser(req.targetUser.id, req.body || {});

      eventService.emitAdminActivity({
        entity: 'user',
        action: 'updated',
        message: `Usuario actualizado: "${user.name}" (#${user.id})`,
        actorId: req.user?.id ?? null
      });

      return res.status(200).json(user);
    } catch (error) {
      if (error.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ error: 'Datos inválidos', details: error.details });
      }
      if (error.code === 'EMAIL_ALREADY_EXISTS') {
        return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
      }
      if (error.code === 'LAST_ADMIN') {
        return res.status(409).json({
          error: 'No se puede quitar el rol de administrador al único administrador activo del sistema'
        });
      }
      throw error; // → apiErrorHandler.serverError (500)
    }
  },

  // DELETE /api/users/:id - Elimina un usuario
  remove: (req, res) => {
    try {
      userService.deleteUser(req.targetUser.id, req.user?.id);

      eventService.emitAdminActivity({
        entity: 'user',
        action: 'deleted',
        message: `Usuario eliminado: "${req.targetUser.name}" (#${req.targetUser.id})`,
        actorId: req.user?.id ?? null
      });
      
      return res.status(200).json({ message: 'Usuario eliminado', user: req.targetUser });
    } catch (error) {
      if (error.code === 'CANNOT_DELETE_SELF') {
        return res.status(409).json({
          error: 'No podés eliminar tu propia cuenta de administrador'
        });
      }
      if (error.code === 'LAST_ADMIN') {
        return res.status(409).json({
          error: 'No se puede eliminar al único administrador activo del sistema'
        });
      }
      // El usuario todavía tiene órdenes asociadas (clave foránea)
      if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        return res.status(409).json({
          error: 'No se puede eliminar: el usuario tiene registros asociados'
        });
      }
      throw error; // → apiErrorHandler.serverError (500)
    }
  }
};

module.exports = usersApiController;
