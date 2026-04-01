// ============================================================
// SOCKET.IO HANDLER — Real-time events
// ============================================================
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const socketHandler = (io) => {
  // Middleware: authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        socket.user = user;
      }
      next();
    } catch (err) {
      // Allow unauthenticated connections (for display screens)
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id} | User: ${socket.user?.name || 'Guest'}`);

    // Join a service-specific room for targeted updates
    socket.on('join:service', (serviceId) => {
      socket.join(`service:${serviceId}`);
      console.log(`Socket ${socket.id} joined room service:${serviceId}`);
    });

    // Join user-specific room for personal notifications
    socket.on('join:user', (userId) => {
      socket.join(`user:${userId}`);
      console.log(`Socket ${socket.id} joined user room: ${userId}`);
    });

    // Admin joins admin room
    socket.on('join:admin', () => {
      if (socket.user?.role === 'admin') {
        socket.join('admin');
        console.log(`Admin ${socket.user.name} joined admin room`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });
};

module.exports = socketHandler;