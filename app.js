require('dotenv').config(); // Para cargar las variables de entorno, al inicio para que estén disponibles en toda la aplicación

// Módulos nativos de Node.js
const http = require('http'); // Para crear el servidor HTTP
const path = require('path'); // Para trabajar con rutas de archivos

// Dependencias externas
const express = require('express'); // Framework web para servidor
const expressLayouts = require('express-ejs-layouts'); // Para usar layouts en EJS
const session = require('express-session'); // Para manejar sesiones
const cors = require('cors'); // Para habilitar CORS, permitir peticiones cruzadas entre diferentes dominios o puertos
const WebSocket = require('ws'); // Para crear el servidor WebSocket

// Configuración y base de datos
const { SESSION_SECRET, IS_PRODUCTION, CORS_ORIGINS } = require('./src/config/env'); // Variables de entorno (incluye orígenes CORS permitidos)
const runMigration = require('./db/migrate'); // Para ejecutar la migración

// Modelos y servicios
const userModel = require('./src/models/userModel'); // Para manejar usuarios
const authService = require('./src/services/authService'); // Para manejar autenticación
const eventService = require('./src/services/eventService'); // Para manejar eventos en tiempo real

// Rutas y middlewares
const routes = require('./src/routes'); // Enrutador principal que agrupa todas las rutas
const apiRoutes = require('./src/routes/api'); // Rutas de la API
const { sessionLocals } = require('./src/middlewares/sessionAuth'); // Middlewares para manejo de sesiones
const cartLocals = require('./src/middlewares/cartLocals'); // Middlewares para manejo de carritos
const errorHandler = require('./src/middlewares/errorHandler'); // Middlewares para manejo de errores
const apiErrorHandler = require('./src/middlewares/apiErrorHandler'); // Manejadores de error de la API

const app = express(); // Inicializar Express
const PORT = process.env.PORT || 3000; // Puerto del servidor (Render asigna uno automáticamente en process.env.PORT)
const HOST = '0.0.0.0'; // Escuchar en todas las interfaces de red (requerido por Render)

// Confiar en el primer proxy inverso (Render maneja HTTPS y reenvía HTTP a Node)
// Necesario para que las cookies con secure: true funcionen en producción
app.set('trust proxy', 1);

// Ejecutar migración inicial de forma idempotente (no duplica ni falla) si existe products.json, gracias a la instrucción INSERT OR IGNORE en db/migrate.js
runMigration();

// Motor de plantillas EJS y Express Layouts
app.set('view engine', 'ejs'); // Motor de plantillas
app.set('views', path.join(__dirname, 'src/views')); // Ruta base de las vistas
app.set('layout', 'layouts/main'); // Ruta relativa desde src/views para layouts
app.use(expressLayouts); // Usar express-ejs-layouts

// Middlewares globales
app.use(express.static(path.join(__dirname, 'public'))); // Exponer archivos estáticos como CSS, JS e imágenes
app.use(express.urlencoded({ extended: false })); // Para procesar envíos POST de formularios
app.use(express.json()); // Para procesar envíos POST de JSON

// Configuración de CORS para la API: restringe los orígenes permitidos y habilita preflight OPTIONS y JWT (Authorization)
const corsOptions = {
  origin: (origin, callback) => {
    // Permite peticiones sin header Origin (ej. Postman, curl o mismo servidor) y los orígenes configurados en CORS_ORIGINS
    if (!origin || CORS_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false); // Rechaza orígenes no autorizados omitiendo los headers CORS
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], // Métodos HTTP permitidos (incluye preflight OPTIONS)
  allowedHeaders: ['Content-Type', 'Authorization'], // Headers permitidos (incluye Authorization para tokens JWT)
  optionsSuccessStatus: 204 // Código de respuesta para solicitudes preflight OPTIONS
};

// Rutas de la API (JSON) + CORS + manejadores de error (antes de sessionMiddleware porque la API usa JWT y no necesita sesión)
app.use('/api', cors(corsOptions)); // Habilitar CORS con orígenes permitidos y soporte preflight para toda la API
app.use('/api', apiRoutes); // Rutas de la API
app.use('/api', apiErrorHandler.notFound); // Manejador de error para rutas no encontradas en la API
app.use('/api', apiErrorHandler.serverError); // Manejador de error para errores del servidor en la API

// Configurar express-session (solo las vistas EJS; la API usa JWT)
// Se guarda en una constante para reutilizarlo también en las conexiones WebSocket
const sessionMiddleware = session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false, // no crea sesión para visitantes que no guardan nada
  cookie: {
    httpOnly: true,                 // la cookie no es legible desde JavaScript
    sameSite: 'lax',                // mitiga CSRF
    secure: IS_PRODUCTION,          // solo por HTTPS en producción
    maxAge: 1000 * 60 * 60          // 1 hora
  }
});

app.use(sessionMiddleware); // Se registra la misma instancia que usará el WebSocket
app.use(sessionLocals); // Identifica al usuario de la sesión
app.use(cartLocals); // Middleware para inicializar el carrito y exponer cartCount a EJS

// Rutas de la aplicación agrupadas en el router principal
app.use('/', routes);

// Middlewares para manejo de errores
app.use(errorHandler.notFound);
app.use(errorHandler.serverError);

// Configurar WebSocket

// 1. Crear el servidor HTTP wrapping (envuelve) Express
const server = http.createServer(app);

// 2. Instanciar el servidor WebSocket ligado al servidor HTTP (no restringe el header Origin, por lo que permite tanto la tienda como el dashboard en Render; el acceso admin se valida por JWT en 'admin:auth')
const wss = new WebSocket.Server({ server });

// Lee la sesión del upgrade y delega el registro del socket a EventService
wss.on("connection", (ws, req) => {
  // Ejecuta el middleware de sesión en el upgrade (res vacío porque no hay respuesta HTTP)
  sessionMiddleware(req, {}, (err) => {
    // Asocia la sesión solo si hay usuario autenticado; anónimos o errores quedan en null (sin eventos del carrito)
    const sessionId = !err && req.session && req.session.user ? req.sessionID : null;

    // Si el socket cerró durante la lectura asíncrona, no se registra
    if (ws.readyState !== WebSocket.OPEN) return;

    eventService.addClient(ws, sessionId); // Recibe el ID de sesión del socket
  });

  // Autenticación del Dashboard de administración por primer mensaje JWT 
  ws.on("message", (rawMessage) => {
    let data;
    try {
      data = JSON.parse(rawMessage.toString());
    } catch {
      return; // Ignora mensajes que no sean JSON válido
    }

    if (!data || data.type !== 'admin:auth') return; // Solo procesa mensajes de tipo 'admin:auth'

    const token = data.payload && typeof data.payload.token === 'string'
      ? data.payload.token.trim()
      : ''; // Extrae el token del payload

    if (!token) {
      ws.close(4001, 'Token no proporcionado');
      return;
    }

    let decoded;
    try {
      decoded = authService.verifyAccessToken(token); // Verifica el token JWT
    } catch {
      ws.close(4001, 'Token inválido o expirado'); // Cierra el socket si el token es inválido o expirado
      return;
    }

    if (decoded.role !== 'admin') {
      ws.close(4003, 'Se requieren permisos de administrador'); // Cierra el socket si el usuario no es administrador
      return;
    }

    const adminUser = userModel.findById(decoded.id); // Busca el usuario en la base de datos
    if (!adminUser || adminUser.role !== 'admin') {
      ws.close(4003, 'Se requieren permisos de administrador'); // Cierra el socket si el usuario no es administrador
      return;
    }

    eventService.registerAdmin(ws, { // Registra el admin en el servicio de eventos
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email
    });
  });

  // Maneja el cierre de la conexión
  ws.on("close", () => {
    eventService.removeClient(ws);
  });

  // Maneja los errores en la conexión
  ws.on("error", (error) => {
    console.error("[WebSocket] Error en la conexión:", error);
  });
});

// Enviar un ping cada 30s para evitar que el proxy de Render cierre conexiones WebSocket inactivas
const WS_PING_INTERVAL = 30000;
const wsHeartbeat = setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.ping(); // El navegador responde pong automáticamente a nivel de protocolo
    }
  });
}, WS_PING_INTERVAL);

// Limpiar el intervalo si el servidor WebSocket se cierra
wss.on('close', () => {
  clearInterval(wsHeartbeat);
});

// Adjuntar el método broadcast del servicio a app si los controladores lo consumen desde req.app
app.set('broadcast', (type, payload) => {
  eventService.broadcast(type, payload); // Envía un mensaje a todos los clientes conectados
});

// Inicia el servidor HTTP y WebSocket
server.listen(PORT, HOST, () => {
  console.log(`Servidor HTTP y WebSocket escuchando en http://${HOST}:${PORT}`);
});

module.exports = app;
