const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireLogin, redirectIfAuthenticated } = require('../middlewares/sessionAuth');

// GET /auth/login (muestra el formulario de inicio de sesión)
router.get('/login', redirectIfAuthenticated, authController.login);

// POST /auth/login (procesa el inicio de sesión)
router.post('/login', redirectIfAuthenticated, authController.processLogin);

// GET /auth/register (muestra el formulario de registro)
router.get('/register', redirectIfAuthenticated, authController.register);

// POST /auth/register (procesa el registro)
router.post('/register', redirectIfAuthenticated, authController.processRegister);

// POST /auth/logout (cierra la sesión)
router.post('/logout', requireLogin, authController.logout);

module.exports = router;
