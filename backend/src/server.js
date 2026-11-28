/**
 * LifeLink - Server & WebSocket Engine
 * Manages HTTP lifecycle and authenticated Socket.IO rooms for real-time telemetry.
 */

const http = require('http');
const app = require('./app');
const config = require('./config/env');
const {
  initSocket,
  emitSocketEvent,
  broadcastEmergencyStatusUpdated,
  broadcastEmergencyCreated,
  getIO,
} = require('./socket/socketManager');

const server = http.createServer(app);
const io = initSocket(server);

// Start listening if run directly
if (require.main === module) {
  server.listen(config.port, () => {
    console.log(
      `[LifeLink Server] Running on http://localhost:${config.port} (Environment: ${config.nodeEnv})`
    );
    console.log(`[LifeLink Server] In-Memory Datastore initialized.`);
  });
}

module.exports = {
  server,
  app,
  io,
  emitSocketEvent,
  broadcastEmergencyStatusUpdated,
  broadcastEmergencyCreated,
  getIO,
};

