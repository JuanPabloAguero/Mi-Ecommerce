// src/services/userService.js
const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // Valida que el correo tenga un formato válido
const SPECIAL_CHAR_REGEX = /[!@#$%^&*(),.?"':{}|<>]/; // Valida que la contraseña tenga caracteres especiales
const VALID_ROLES = ['consumer', 'admin'];
const MAX_NAME_LENGTH = 100;

// Error con código para que cada controlador decida la respuesta
function serviceError(code, details = []) {
  const error = new Error(code);
  error.code = code;
  error.details = details;
  return error;
}

// Convierte a string y evita que .trim() falle si la API recibe un número, null u objeto
const asString = (value) => (typeof value === 'string' ? value : '');

// Reglas compartidas de contraseña segura (usadas tanto en registro público como en alta desde el dashboard)
function validatePassword(password, { forbiddenTerms = [], email = '' } = {}) {
  const errors = [];

  if (!password.trim()) {
    errors.push('El campo Contraseña es obligatorio.');
    return errors;
  }

  if (password.length < 8) errors.push('La contraseña debe tener al menos 8 caracteres.');
  if (!/[a-zA-Z]/.test(password)) errors.push('La contraseña debe incluir al menos una letra.');
  if (!/[0-9]/.test(password)) errors.push('La contraseña debe incluir al menos un número.');
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    errors.push('La contraseña debe incluir al menos un carácter especial.');
  }

  const lowerPass = password.toLowerCase();
  const forbiddenStrings = ['password', '1234', 'qwerty', 'miecommerce', ...forbiddenTerms];

  for (const forbidden of forbiddenStrings) {
    if (forbidden && lowerPass.includes(forbidden)) {
      errors.push(`La contraseña no debe contener la cadena prohibida: "${forbidden}".`);
      break;
    }
  }

  if (email && lowerPass === email) {
    errors.push('La contraseña no puede ser igual al correo electrónico.');
  }

  return errors;
}

// Validación para el registro público de usuarios
function validateRegistration(data = {}) {
  const firstName = asString(data.firstName).trim();
  const lastName = asString(data.lastName).trim();
  const email = asString(data.email).trim().toLowerCase();
  const password = asString(data.password);
  const errors = [];

  if (!firstName) errors.push('El campo Nombre es obligatorio.');
  if (!lastName) errors.push('El campo Apellido es obligatorio.');
  if (!email) errors.push('El campo Email es obligatorio.');

  if (email && !EMAIL_REGEX.test(email)) {
    errors.push('El email ingresado no es válido.');
  }

  // Valida que la contraseña cumpla con los criterios de seguridad
  errors.push(
    ...validatePassword(password, { // se agrega el email y el nombre para validar que la contraseña no sea igual al email o al nombre
      forbiddenTerms: firstName ? [firstName.toLowerCase()] : [], 
      email
    })
  );

  return { errors, clean: { firstName, lastName, email, password } };
}

// Validación para el CRUD administrativo (alta y modificación desde el dashboard)
function validateAdminUserData(data = {}, { requirePassword = false } = {}) {
  const name = asString(data.name).trim();
  const email = asString(data.email).trim().toLowerCase();
  const role = asString(data.role).trim().toLowerCase();
  const password = asString(data.password);
  const errors = [];

  if (!name) {
    errors.push('El campo Nombre es obligatorio.');
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.push(`El nombre no puede superar los ${MAX_NAME_LENGTH} caracteres.`);
  }

  if (!email) {
    errors.push('El campo Email es obligatorio.');
  } else if (!EMAIL_REGEX.test(email)) {
    errors.push('El email ingresado no es válido.');
  }

  if (!VALID_ROLES.includes(role)) {
    errors.push('El rol debe ser "consumer" o "admin".');
  }

  // En el alta administrativa se valida contraseña; en la edición no se modifica desde este endpoint
  if (requirePassword) {
    const firstWord = name.split(/\s+/)[0]; // toma la primera palabra del nombre como término prohibido
    errors.push(
      ...validatePassword(password, {
        forbiddenTerms: firstWord ? [firstWord.toLowerCase()] : [], // se agrega la primera palabra del nombre como término prohibido
        email
      })
    );
  }

  return { errors, clean: { name, email, role, password } };
}

// Registro público de usuario (asigna siempre rol consumer)
async function register(data) {
  const { errors, clean } = validateRegistration(data);
  if (errors.length > 0) {
    throw serviceError('VALIDATION_ERROR', errors);
  }

  if (userModel.findByEmail(clean.email)) {
    throw serviceError('EMAIL_ALREADY_EXISTS');
  }

  // Hashear la contraseña antes de guardarla
  const passwordHash = await bcrypt.hash(clean.password, SALT_ROUNDS);

  try {
    return userModel.create({
      name: `${clean.firstName} ${clean.lastName}`,
      email: clean.email,
      passwordHash,
      role: 'consumer' // siempre consumer: el rol nunca se toma del request
    });
  } catch (error) {
    // Respaldo ante dos registros simultáneos con el mismo email
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw serviceError('EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

// Listado completo de usuarios (datos públicos, sin password_hash)
function getAllUsers() {
  return userModel.findAll();
}

// Obtiene un usuario por su ID (o null si no existe)
function getUserById(id) {
  return userModel.findById(id);
}

// Cantidad total de usuarios registrados
function countUsers() {
  return userModel.count();
}

// Alta de usuario desde el panel administrativo (permite elegir rol consumer o admin)
async function createUser(data = {}) {
  const { errors, clean } = validateAdminUserData(data, { requirePassword: true });
  if (errors.length > 0) {
    throw serviceError('VALIDATION_ERROR', errors);
  }

  if (userModel.findByEmail(clean.email)) {
    throw serviceError('EMAIL_ALREADY_EXISTS');
  }

  // Hashear la contraseña antes de guardarla
  const passwordHash = await bcrypt.hash(clean.password, SALT_ROUNDS);

  try {
    return userModel.create({
      name: clean.name,
      email: clean.email,
      passwordHash,
      role: clean.role
    });
  } catch (error) {
    // Respaldo ante dos altas simultáneas con el mismo email
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw serviceError('EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

// Modificación de nombre, correo y rol desde el panel administrativo
function updateUser(id, data = {}) {
  const { errors, clean } = validateAdminUserData(data, { requirePassword: false });
  if (errors.length > 0) {
    throw serviceError('VALIDATION_ERROR', errors);
  }

  const existingUser = userModel.findById(id);
  if (!existingUser) {
    throw serviceError('USER_NOT_FOUND');
  }

  // Verifica que el nuevo correo no pertenezca a otro usuario
  const existingByEmail = userModel.findByEmail(clean.email);
  if (existingByEmail && existingByEmail.id !== id) {
    throw serviceError('EMAIL_ALREADY_EXISTS');
  }

  // Regla crítica: impedir que el único administrador activo pierda su rol
  if (existingUser.role === 'admin' && clean.role !== 'admin' && userModel.countByRole('admin') <= 1) {
    throw serviceError('LAST_ADMIN');
  }

  try {
    return userModel.update(id, {
      name: clean.name,
      email: clean.email,
      role: clean.role
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw serviceError('EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

// Eliminación de usuario desde el panel administrativo
function deleteUser(id, actorUserId = null) {
  const existingUser = userModel.findById(id);
  if (!existingUser) {
    throw serviceError('USER_NOT_FOUND');
  }

  // Evita que un administrador elimine su propia cuenta mientras está autenticado
  if (actorUserId !== null && Number(actorUserId) === id) {
    throw serviceError('CANNOT_DELETE_SELF');
  }

  // Regla crítica: impedir eliminar al único administrador activo del sistema
  if (existingUser.role === 'admin' && userModel.countByRole('admin') <= 1) {
    throw serviceError('LAST_ADMIN');
  }

  return userModel.remove(id);
}

module.exports = {
  validateRegistration,
  validateAdminUserData,
  register,
  getAllUsers,
  getUserById,
  countUsers,
  createUser,
  updateUser,
  deleteUser
};
