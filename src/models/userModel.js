// src/models/userModel.js
const db = require('../../db/database');

// Campos "públicos": nunca incluyen password_hash
const PUBLIC_FIELDS = 'id, name, email, role, created_at';

const userModel = {
  // Devuelve todos los usuarios ordenados por ID (sin password_hash)
  findAll: () => {
    return db.prepare(`SELECT ${PUBLIC_FIELDS} FROM users ORDER BY id`).all();
  },

  // Busca un usuario por su id, devuelve el usuario sin password_hash
  findById: (id) => {
    return db.prepare(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`).get(id) || null;
  },

  // Busca un usuario por su email, devuelve el usuario completo con password_hash (para verificar contraseña)
  findByEmail: (email) => {
    return db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? COLLATE NOCASE')
      .get(email) || null;
  },

  // Inserta y devuelve el usuario SIN password_hash
  create: ({ name, email, passwordHash, role }) => {
    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return userModel.findById(Number(info.lastInsertRowid));
  },

  // Actualiza nombre, correo y rol de un usuario existente y devuelve los datos públicos actualizados
  update: (id, { name, email, role }) => {
    db.prepare('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?').run(name, email, role, id);
    return userModel.findById(id);
  },

  // Elimina un usuario por ID; devuelve true si se borró una fila
  remove: (id) => {
    const info = db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return info.changes > 0;
  },

  // Cantidad total de usuarios registrados
  count: () => {
    return db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  },

  // Cantidad de usuarios con un rol específico (útil para proteger al último admin activo)
  countByRole: (role) => {
    return db.prepare('SELECT COUNT(*) AS total FROM users WHERE role = ?').get(role).total;
  }
};

module.exports = userModel;
