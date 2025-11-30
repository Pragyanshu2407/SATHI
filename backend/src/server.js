const http = require('http')
const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const { createApp } = require('./app')
const { env } = require('./config/env')
const { setIO, joinUserRoom } = require('./realtime/io')
const { startStatsJob } = require('./jobs/fetchStats')

const app = createApp()
const server = http.createServer(app)

// Start background jobs
startStatsJob()

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection', err)
})
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception', err)
})

const io = new Server(server, {
  cors: { origin: env.corsOrigin, credentials: true }
})

io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token
  if (!token) return next(new Error('unauthorized'))
  try {
    const payload = jwt.verify(token, env.jwtSecret)
    socket.userId = payload.sub
    next()
  } catch {
    next(new Error('unauthorized'))
  }
})

io.on('connection', socket => {
  const userId = socket.userId
  if (userId) joinUserRoom(socket, userId)
  socket.on('disconnect', () => {})
})

setIO(io)

let currentPort = env.port
const start = (port) => {
  currentPort = port
  server.listen(port, () => {
    console.log('Backend started', { port: currentPort, env: env.nodeEnv })
  })
}

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    start(currentPort + 1)
  } else {
    throw err
  }
})

start(env.port)
