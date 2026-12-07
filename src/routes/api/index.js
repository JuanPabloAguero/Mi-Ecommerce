// src/routes/api/index.js
const express = require('express');
const router = express.Router();
const productsApiRoutes = require('./productsApiRoutes');
const categoriesApiRoutes = require('./categoriesApiRoutes');
const usersApiRoutes = require('./usersApiRoutes');
const statsApiRoutes = require('./statsApiRoutes');
const authApiRoutes = require('./authApiRoutes');

// Healthcheck público: GET /api
router.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'API de Mi Ecommerce' });
});

router.use('/auth', authApiRoutes); // Rutas públicas para registro y login

// La protección de estos recursos se define dentro de cada archivo de rutas
router.use('/products', productsApiRoutes);
router.use('/categories', categoriesApiRoutes);
router.use('/users', usersApiRoutes);
router.use('/stats', statsApiRoutes);

module.exports = router;
