// src/routes/api/usersApiRoutes.js
const express = require('express');
const router = express.Router();
const usersApiController = require('../../controllers/api/usersApiController');
const apiUserId = require('../../middlewares/apiUserId');
const verifyToken = require('../../middlewares/verifyToken');
const requireAdmin = require('../../middlewares/requireAdmin');

// A diferencia de productos y categorías, TODAS las rutas de usuarios (incluidos los GET)
// exigen token válido y rol administrador para no exponer correos ni roles públicamente.
router.use(verifyToken, requireAdmin);

router.get('/', usersApiController.list);
router.get('/:id', apiUserId, usersApiController.detail);
router.post('/', usersApiController.create);
router.put('/:id', apiUserId, usersApiController.update);
router.delete('/:id', apiUserId, usersApiController.remove);

module.exports = router;
