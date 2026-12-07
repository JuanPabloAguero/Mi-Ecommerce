// src/middlewares/requireAdmin.js

// Middleware para restringir rutas de la API solo a administradores
const requireAdmin = (req, res, next) => {
  // Si se usó sin verifyToken antes, no hay identidad: es un 401, no un 403 (autenticación)
  if (!req.user) {
    return res.status(401).json({ error: 'Autenticación requerida' });
  }

  // Verificar que el usuario tenga rol de administrador (autorización)
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado: se requieren permisos de administrador' });
  }

  next(); // Autorizado: continuar hacia la ruta
};

module.exports = requireAdmin;
