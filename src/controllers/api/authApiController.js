// src/controllers/api/authApiController.js
const userService = require('../../services/userService');
const authService = require('../../services/authService');
const eventService = require('../../services/eventService');

const authApiController = {
  // POST /api/auth/register - Registrar un nuevo usuario desde la API
  register: async (req, res) => {
    try {
      // Crear el usuario validando y encriptando los datos recibidos
      const user = await userService.register(req.body || {});

      // Notificar al panel de administración sobre el nuevo registro
      eventService.emitAdminActivity({
        entity: 'user',
        action: 'created',
        message: `Nuevo usuario registrado: "${user.name}" (#${user.id})`,
        actorId: user.id
      });

      // Responder con 201 (Created) y los datos públicos del usuario
      return res.status(201).json(user);
    } catch (error) {
      // Datos faltantes o con formato incorrecto
      if (error.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ error: 'Datos inválidos', details: error.details });
      }
      // Ya existe un usuario registrado con ese correo
      if (error.code === 'EMAIL_ALREADY_EXISTS') {
        return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
      }
      throw error; // → apiErrorHandler.serverError (500)
    }
  },

  // POST /api/auth/login - Autenticar credenciales y devolver token/usuario
  login: async (req, res) => {
    try {
      // Extraer email y contraseña del cuerpo de la petición
      const { email, password } = req.body || {};
      // Verificar credenciales (autenticación) y generar la respuesta de autenticación (token y datos del usuario)
      const result = await authService.login(email, password);
      return res.status(200).json(result);
    } catch (error) {
      // Email inexistente o contraseña incorrecta
      if (error.code === 'INVALID_CREDENTIALS') {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }
      throw error; // → apiErrorHandler.serverError (500)
    }
  }
};

module.exports = authApiController;
