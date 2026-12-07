// src/services/authService.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

// Crea un error con código para que el controlador decida la respuesta
function authError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

// Valida credenciales y devuelve el usuario SIN password_hash.
// Lo reutilizarán el login por JWT (API) y el login por sesión (EJS).
async function authenticate(email, password) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanEmail || typeof password !== 'string' || !password) {
    throw authError('INVALID_CREDENTIALS');
  }

  const user = userModel.findByEmail(cleanEmail);
  if (!user) {
    throw authError('INVALID_CREDENTIALS');
  }

  // Comparar la contraseña ingresada con el hash guardado
  const validPassword = await bcrypt.compare(password, user.password_hash);
  if (!validPassword) {
    throw authError('INVALID_CREDENTIALS');
  }

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// Firma el JWT con los datos mínimos para identificar al usuario
function generateToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role }, // Payload con ID (sub), email y rol
    JWT_SECRET, // Clave secreta para firmar el token
    { expiresIn: JWT_EXPIRES_IN } // Tiempo de expiración configurado
  );
}

// Flujo completo para la API: credenciales → usuario + token
async function login(email, password) {
  const user = await authenticate(email, password);
  const token = generateToken(user);
  return { token, user };
}

// Verifica la firma y la expiración del JWT. Devuelve el usuario identificado.
function verifyAccessToken(token) {
  try {
    // Verificar firma con HS256 (Hash-based Message Authentication Code con SHA-256) para evitar algoritmos inseguros
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }); // retorna el payload del token decodificado (sub, email, role)

    return {
      id: Number(decoded.sub), // se convierte a number porque jwt.verify devuelve un objeto con propiedades en formato string
      email: decoded.email,
      role: decoded.role
    };
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw authError('TOKEN_EXPIRED');
    }
    throw authError('INVALID_TOKEN');
  }
}

module.exports = {
  authenticate,
  generateToken,
  login,
  verifyAccessToken
};
