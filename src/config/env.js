// src/config/env.js
require('dotenv').config(); // Carga las variables de entorno del archivo .env

// Verifica que las variables de entorno necesarias estén definidas
['JWT_SECRET', 'SESSION_SECRET'].forEach((name) => {
  if (!process.env[name]) {
    throw new Error(`Falta la variable de entorno ${name} (revisa tu archivo .env)`); // Lanza un error si falta una variable de entorno
  }
});

module.exports = {
  JWT_SECRET: process.env.JWT_SECRET, // JWT_SECRET se usa para firmar y verificar tokens JWT
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h', // JWT_EXPIRES_IN es el tiempo de expiración de los tokens JWT
  SESSION_SECRET: process.env.SESSION_SECRET, // SESSION_SECRET se usa para firmar y verificar tokens de sesión
  IS_PRODUCTION: process.env.NODE_ENV === 'production' // IS_PRODUCTION se usa para determinar si la aplicación está en producción
};
