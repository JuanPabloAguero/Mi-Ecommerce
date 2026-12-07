// src/middlewares/apiUserId.js
const userService = require('../services/userService');

// Valida que :id sea un entero positivo y carga el usuario objetivo en req.targetUser.
const apiUserId = (req, res, next) => {
  const id = Number(req.params.id); // Convertir parámetro de URL a número

  // Validar que sea un entero positivo
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El id debe ser un número entero válido' });
  }

  // Buscar el usuario en la base de datos
  const user = userService.getUserById(id);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  req.targetUser = user; // Disponible para el controlador. Guarda el usuario en req.targetUser y no en req.user para no sobrescribir al usuario autenticado por verifyToken.
  next(); // Continuar hacia la ruta
};

module.exports = apiUserId;
