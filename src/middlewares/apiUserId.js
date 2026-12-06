// src/middlewares/apiUserId.js
const userService = require('../services/userService');

// Valida que :id sea un entero positivo y carga el usuario objetivo en req.targetUser.
// Se usa req.targetUser (y no req.user) para no sobrescribir al usuario autenticado por verifyToken.
const apiUserId = (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El id debe ser un número entero válido' });
  }

  const user = userService.getUserById(id);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  req.targetUser = user;
  next();
};

module.exports = apiUserId;
