// db/database.js
const Database = require('better-sqlite3'); // Librería para manejar la base de datos SQLite
const path = require('path');
const fs = require('fs'); // Módulo para manejar el sistema de archivos

// Permite definir una ruta externa (ej. disco persistente) o usar la ruta local por defecto
const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.db'); // Ruta de la base de datos SQLite
const db = new Database(dbPath); // Conexión a SQLite

// Habilitar claves foráneas en SQLite
db.pragma('foreign_keys = ON');

// Leer y ejecutar el esquema SQL inicial
const schemaPath = path.join(__dirname, 'schema.sql'); // Ruta del esquema SQL inicial
const schemaSql = fs.readFileSync(schemaPath, 'utf8'); // Lee el esquema SQL inicial

// Ejecutar todas las sentencias DDL (CREATE TABLE, INSERT, ...)
db.exec(schemaSql); // Ejecuta el esquema SQL inicial

module.exports = db; // Exporta la conexión a la base de datos para usarla principalmente en la capa de modelos y en migrate.js
