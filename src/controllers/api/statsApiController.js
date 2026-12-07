// src/controllers/api/statsApiController.js
const statsService = require('../../services/statsService');

const statsApiController = {
  // GET /api/stats - Obtener métricas y estadísticas generales del e-commerce
  summary: (req, res) => {
    // Consultar al servicio de estadísticas y devolver el resumen en JSON
    res.status(200).json(statsService.getGeneralStats());
  }
};

module.exports = statsApiController;
