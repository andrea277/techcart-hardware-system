let ioInstance = null;

function initSocket(io) {
  ioInstance = io;
  io.on('connection', (socket) => {
    socket.on('joinRole', (role) => {
      if (role) {
        socket.join(`role:${role}`);
      }
    });
    socket.on('joinUser', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
      }
    });
  });
}

function emitEvent(room, eventName, payload) {
  if (!ioInstance) {
    return;
  }
  if (room) {
    ioInstance.to(room).emit(eventName, payload);
  } else {
    ioInstance.emit(eventName, payload);
  }
}

module.exports = { initSocket, emitEvent };