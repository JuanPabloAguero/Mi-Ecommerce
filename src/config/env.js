// src/config/env.js
require('dotenv').config(); // Carga las variables de entorno del archivo .env

// Verifica que las variables de entorno necesarias estén definidas
['JWT_SECRET', 'SESSION_SECRET'].forEach((name) => {
  if (!process.env[name]) {
    throw new Error(`Falta la variable de entorno ${name} (revisa tu archivo .env)`); // Lanza un error si falta una variable de entorno
  }
});

const IS_PRODUCTION = process.env.NODE_ENV === 'production'; // Determina si la aplicación está en producción

// Orígenes permitidos por defecto si no se define CORS_ORIGIN en las variables de entorno
const DEFAULT_CORS_ORIGINS = IS_PRODUCTION
  ? ['https://mi-ecommerce-dashboard.onrender.com'] // En producción solo se permite el dashboard desplegado
  : [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:3000',
      'https://mi-ecommerce-dashboard.onrender.com'
    ]; // En desarrollo se permiten los orígenes locales habituales y el dashboard de producción

// Parsea CORS_ORIGIN como una lista separada por comas, limpiando espacios y barras finales
const parseCorsOrigins = (value) => {
  if (!value) return DEFAULT_CORS_ORIGINS;
  const origins = value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, '')) // Quita espacios y "/" final para comparar exactamente con el header Origin
    .filter(Boolean);
  return origins.length > 0 ? origins : DEFAULT_CORS_ORIGINS;
};

module.exports = {
  JWT_SECRET: process.env.JWT_SECRET, // JWT_SECRET se usa para firmar y verificar tokens JWT
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h', // JWT_EXPIRES_IN es el tiempo de expiración de los tokens JWT
  SESSION_SECRET: process.env.SESSION_SECRET, // SESSION_SECRET se usa para firmar y verificar tokens de sesión
  IS_PRODUCTION, // IS_PRODUCTION se usa para determinar si la aplicación está en producción
  CORS_ORIGINS: parseCorsOrigins(process.env.CORS_ORIGIN) // Lista de orígenes permitidos para solicitudes CORS a la API
};
