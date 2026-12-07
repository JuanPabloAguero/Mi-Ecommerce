// src/middlewares/verifyToken.js
const authService = require('../services/authService'); // Servicio para verificar tokens JWT

// Middleware para proteger rutas de la API con JWT
const verifyToken = (req, res, next) => {
  // 1. Leer la cabecera Authorization: "Bearer <token>"
  const authHeader = req.headers.authorization || '';
  const [scheme, token, ...extra] = authHeader.split(' '); // Separar esquema, token y posibles partes extra

  // 2. Verificar que tenga exactamente el formato "Bearer <token>"
  if (scheme !== 'Bearer' || !token || extra.length > 0) {
    return res.status(401).json({ error: 'Token no proporcionado o formato inválido' });
  }

  // 3. Validar firma y expiración, y guardar el usuario en req.user
  try {
    req.user = authService.verifyAccessToken(token);
    return next(); // Continuar hacia la ruta protegida
  } catch (error) {
    if (error.code === 'TOKEN_EXPIRED') {
      return res.status(401).json({ error: 'Token expirado' });
    }
    if (error.code === 'INVALID_TOKEN') {
      return res.status(401).json({ error: 'Token inválido' });
    }
    return next(error); // Pasar errores inesperados al manejador de errores
  }
};

module.exports = verifyToken;
