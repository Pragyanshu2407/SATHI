let ioInstance = null

const setIO = (io) => {
  ioInstance = io
}

const getIO = () => ioInstance

const joinUserRoom = (socket, userId) => {
  socket.join(`user:${userId}`)
}

const emitToUser = (userId, event, payload) => {
  ioInstance && ioInstance.to(`user:${userId}`).emit(event, payload)
}

module.exports = { setIO, getIO, joinUserRoom, emitToUser }
