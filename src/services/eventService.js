class EventService {
  constructor() {
    // Set privado para almacenar las conexiones WebSocket activas
    this.clients = new Set();
  }

  /**
   * Registrar una nueva conexión WebSocket activa
   * @param {WebSocket} ws 
   * @param {string|null} sessionId ID de la sesión autenticada dueña del socket (null si es anónimo)
   */
  addClient(ws, sessionId = null) {
    ws.sessionId = sessionId; // asocia el socket a su sesión para enviarle solo sus propios eventos
    this.clients.add(ws); // agrega el socket a la colección de conexiones activas
    console.log(`[EventService] Cliente conectado. Total activos: ${this.clients.size}`);
  }

  /**
   * Eliminar una conexión cerrada de la colección
   * @param {WebSocket} ws 
   */
  removeClient(ws) {
    const wasAdmin = Boolean(ws && ws.adminUser); // Guardar si era admin antes de limpiar
    if (ws) {
      ws.adminUser = null; // elimina al admin del socket
    }
    this.clients.delete(ws); // elimina el socket de la colección de conexiones activas
    console.log(`[EventService] Cliente desconectado. Total activos: ${this.clients.size}`);

    // Notificar presencia actualizada si se desconectó un admin
    if (wasAdmin) {
      this.broadcastAdminPresence(); // notifica a los administradores conectados que un admin se desconectó
    }
  }

  /**
   * Serializa el mensaje respetando el protocolo estandarizado
   * @param {string} type 
   * @param {Object} payload 
   * @returns {string} Mensaje JSON encriptado/serializado
   */
  serialize(type, payload = {}) {
    return JSON.stringify({ type, payload });
  }

  /**
   * Emitir un evento a una conexión WebSocket específica
   * @param {WebSocket} ws 
   * @param {string} type 
   * @param {Object} payload 
   */
  emitTo(ws, type, payload) {
    if (ws && ws.readyState === 1) { // 1 === WebSocket.OPEN
      const message = this.serialize(type, payload);
      ws.send(message);
    }
  }

  /**
   * Emitir un evento solo a las conexiones que pertenecen a una sesión
   * (por ejemplo, todas las pestañas abiertas por la misma persona)
   * @param {string} sessionId 
   * @param {string} type 
   * @param {Object} payload 
   */
  emitToSession(sessionId, type, payload) {
    if (!sessionId) return; // sin sesión no hay destinatario: nunca se envía a sockets anónimos

    this.clients.forEach((client) => {
      if (client.sessionId === sessionId) {
        this.emitTo(client, type, payload); // reutiliza emitTo, que verifica que el socket esté abierto
      }
    });
  }

  /**
   * Realizar broadcast de un evento a todas las conexiones activas
   * @param {string} type 
   * @param {Object} payload 
   */
  broadcast(type, payload) {
    const message = this.serialize(type, payload);
    this.clients.forEach((client) => {
      if (client.readyState === 1) { // WebSocket.OPEN
        client.send(message);
      }
    });
  }

  /**
   * Registrar un socket autenticado como administrador y actualizar la presencia
   * @param {WebSocket} ws
   * @param {{ id: number, name: string, email: string }} adminUser
   */
  registerAdmin(ws, adminUser) {
    if (!ws || ws.readyState !== 1 || !adminUser) return; // Ignorar si el socket no está abierto o faltan datos

    ws.adminUser = {
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email
    };

    // Garantiza que el socket esté registrado aunque admin:auth llegue antes de finalizar sessionMiddleware
    this.clients.add(ws);
    this.broadcastAdminPresence();
  }

  /**
   * Obtener la lista de administradores conectados, deduplicados por ID
   * @returns {Array<{ id: number, name: string, email: string }>}
   */
  getOnlineAdmins() {
    const adminsById = new Map(); // Map para evitar duplicados si un admin tiene varias pestañas

    this.clients.forEach((client) => {
      if (client.readyState === 1 && client.adminUser) {
        adminsById.set(client.adminUser.id, { // map key: admin id, value: {id, name, email}
          id: client.adminUser.id,
          name: client.adminUser.name,
          email: client.adminUser.email
        });
      }
    });

    return Array.from(adminsById.values());
  }

  /**
   * Emitir un evento exclusivamente a los sockets autenticados como administradores
   * @param {string} type
   * @param {Object} payload
   */
  emitToAdmins(type, payload) {
    this.clients.forEach((client) => {
      if (client.adminUser) { // verifica si el socket está autenticado como administrador
        this.emitTo(client, type, payload); // Reutiliza emitTo para verificar readyState
      }
    });
  }

  /**
   * Enviar la lista actualizada de administradores conectados solo a los sockets de admins
   */
  broadcastAdminPresence() {
    this.emitToAdmins('admin:presence', {
      admins: this.getOnlineAdmins()
    });
  }

  /**
   * Emitir una notificación de actividad en vivo a todos los administradores conectados ante cada registro o CRUD
   * @param {{ entity: string, action: string, message: string, actorId?: number|null }} activity
   */
  emitAdminActivity({ entity, action, message, actorId = null }) {
    this.emitToAdmins('admin:activity', {
      entity,
      action,
      message,
      actorId,
      timestamp: new Date().toISOString() // Marca de tiempo ISO para el feed en vivo
    });
  }
}

// Exportar una única instancia (Singleton) para toda la aplicación
module.exports = new EventService();
