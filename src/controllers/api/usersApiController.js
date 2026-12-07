// src/controllers/api/usersApiController.js
const userService = require('../../services/userService');
const eventService = require('../../services/eventService');

const usersApiController = {
  // GET /api/users - Lista todos los usuarios (sin password_hash)
  list: (req, res) => {
    // Obtener y devolver la lista de usuarios con campos públicos
    res.status(200).json(userService.getAllUsers());
  },

  // GET /api/users/:id - Devuelve el usuario cargado previamente por apiUserId
  detail: (req, res) => {
    // Usar req.targetUser adjuntado por el middleware de validación de ID
    res.status(200).json(req.targetUser);
  },

  // POST /api/users - Crea un usuario (consumer o admin) desde el dashboard
  create: async (req, res) => {
    try {
      // Crear el usuario validando campos y encriptando la contraseña
      const user = await userService.createUser(req.body || {});

      // Notificar al panel admin quién creó al nuevo usuario
      eventService.emitAdminActivity({
        entity: 'user',
        action: 'created',
        message: `Usuario creado: "${user.name}" (#${user.id})`,
        actorId: req.user?.id ?? null
      });

      // Responder con 201 (Created) y el usuario creado
      return res.status(201).json(user);
    } catch (error) {
      // Campos inválidos o faltantes
      if (error.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ error: 'Datos inválidos', details: error.details });
      }
      // Correo ya registrado en el sistema
      if (error.code === 'EMAIL_ALREADY_EXISTS') {
        return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
      }
      throw error; // → apiErrorHandler.serverError (500)
    }
  },

  // PUT /api/users/:id - Modifica nombre, correo y rol de un usuario existente
  update: (req, res) => {
    try {
      // Actualizar el usuario objetivo usando su ID validado
      const user = userService.updateUser(req.targetUser.id, req.body || {});

      // Emitir evento de actividad con el cambio realizado
      eventService.emitAdminActivity({
        entity: 'user',
        action: 'updated',
        message: `Usuario actualizado: "${user.name}" (#${user.id})`,
        actorId: req.user?.id ?? null
      });

      return res.status(200).json(user);
    } catch (error) {
      // Error en la validación de los datos enviados
      if (error.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ error: 'Datos inválidos', details: error.details });
      }
      // El nuevo email ya pertenece a otra cuenta
      if (error.code === 'EMAIL_ALREADY_EXISTS') {
        return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
      }
      // Impedir dejar el sistema sin ningún administrador activo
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
      // Pasar el ID objetivo y el ID del admin actual para validar reglas de seguridad
      userService.deleteUser(req.targetUser.id, req.user?.id);

      // Registrar la baja del usuario en el feed de actividad admin
      eventService.emitAdminActivity({
        entity: 'user',
        action: 'deleted',
        message: `Usuario eliminado: "${req.targetUser.name}" (#${req.targetUser.id})`,
        actorId: req.user?.id ?? null
      });
      
      return res.status(200).json({ message: 'Usuario eliminado', user: req.targetUser });
    } catch (error) {
      // Evitar que un administrador elimine su propia sesión/cuenta
      if (error.code === 'CANNOT_DELETE_SELF') {
        return res.status(409).json({
          error: 'No podés eliminar tu propia cuenta de administrador'
        });
      }
      // Evitar eliminar al último administrador del sistema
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
