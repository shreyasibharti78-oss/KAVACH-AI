import jwt from 'jsonwebtoken';
import LocationShare from '../models/LocationShare.js';

/**
 * Configure Socket.io rooms, auth, and live location sharing events.
 */
export const setupSocketHandlers = (io) => {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next();
      const secret = process.env.JWT_SECRET || 'kavach_dev_jwt_secret_2026';
      const decoded = jwt.verify(token, secret);
      socket.userId = decoded.id;
      next();
    } catch {
      next();
    }
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    socket.on('location:update', async (payload) => {
      if (!socket.userId) return;
      const { latitude, longitude, accuracy, isSharing } = payload || {};
      if (typeof latitude !== 'number' || typeof longitude !== 'number') return;

      const googleMapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
      try {
        const updated = await LocationShare.findOneAndUpdate(
          { userId: socket.userId },
          {
            isSharing: Boolean(isSharing),
            latitude,
            longitude,
            accuracy: accuracy ?? null,
            googleMapsUrl,
            lastUpdatedAt: new Date(),
          },
          { upsert: true, new: true }
        );
        io.to(`user:${socket.userId}`).emit('location:synced', updated);
      } catch (err) {
        console.error('[Socket] Location update error:', err.message);
      }
    });

    socket.on('disconnect', () => {
      // Room cleanup handled automatically by socket.io
    });
  });
};
