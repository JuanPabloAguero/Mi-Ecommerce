const userService = require('../services/userService');
const authService = require('../services/authService');
const eventService = require('../services/eventService');

const authController = {
  // Mostrar el formulario de inicio de sesión sin layout ni errores previos
  login: (req, res) => {
    res.render('pages/login', { layout: false, errors: [], oldData: {} });
  },

  // Procesar el inicio de sesión y crear la sesión del usuario
  processLogin: async (req, res, next) => {
    try {
      // Extraer credenciales enviadas desde el formulario
      const { email, password } = req.body;
      // Mismo servicio y misma validación bcrypt que usa la API
      const user = await authService.authenticate(email, password);

      // Nuevo id de sesión al autenticarse (evita session fixation: usuario malintencionado no pueda robar la sesión)
      req.session.regenerate((err) => {
        if (err) return next(err);
        // Guardar en sesión los datos seguros del usuario ({ id, name, email, role }, sin password_hash)
        req.session.user = user;
        // Guardar la sesión explícitamente antes de redirigir al inicio
        req.session.save((err) => {
          if (err) return next(err);
          res.redirect('/');
        });
      });
    } catch (error) {
      // Si las credenciales son incorrectas, volver al login con estado 401 y conservar el email
      if (error.code === 'INVALID_CREDENTIALS') {
        const email = typeof req.body.email === 'string' ? req.body.email : '';
        return res.status(401).render('pages/login', {
          layout: false, errors: ['Credenciales inválidas'], oldData: { email }
        });
      }
      // Re-lanzar errores inesperados para que los maneje el errorHandler
      throw error;
    }
  },

  // Cerrar la sesión del usuario
  logout: (req, res, next) => {
    // Elimina la sesión completa (usuario y carrito) del servidor
    req.session.destroy((err) => {
      if (err) return next(err);
      // Borrar la cookie de sesión del navegador y volver al inicio
      res.clearCookie('connect.sid');
      res.redirect('/');
    });
  },

  // Mostrar el formulario de registro sin layout ni errores previos
  register: (req, res) => {
    res.render('pages/register', { layout: false, errors: [], oldData: {} });
  },

  // Procesar el registro tras pasar la validación
  processRegister: async (req, res) => {
    try {
      // Crear el usuario en la base de datos
      const user = await userService.register(req.body);

      // Notificar al panel de administración (Frontend CSR) sobre el nuevo registro
      eventService.emitAdminActivity({
        entity: 'user',
        action: 'created',
        message: `Nuevo usuario registrado: "${user.name}" (#${user.id})`,
        actorId: user.id
      });

      // Redirigir al login tras un registro exitoso
      return res.redirect('/login');
    } catch (error) {
      // Conservar los datos ingresados (excepto contraseñas) para repoblar el formulario
      const { firstName = '', lastName = '', email = '' } = req.body;
      const oldData = { firstName, lastName, email };

      // Errores de validación de campos: responder con 400 y el detalle de errores
      if (error.code === 'VALIDATION_ERROR') {
        return res.status(400).render('pages/register', {
          layout: false, errors: error.details, oldData
        });
      }

      // Email ya registrado: responder con 409 (Conflict)
      if (error.code === 'EMAIL_ALREADY_EXISTS') {
        return res.status(409).render('pages/register', {
          layout: false, errors: ['Ya existe una cuenta con ese email.'], oldData
        });
      }

      throw error; // Express 5 lo envía a errorHandler.serverError (500)
    }
  }
};

module.exports = authController;
