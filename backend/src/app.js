const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const cookieParser = require('cookie-parser')
const path = require('path')
const { env } = require('./config/env')
const { router } = require('./routes')
const { authRouter } = require('./routes/modules/auth')
const passport = require('passport')
require('./security/passport')

const createApp = () => {
  const app = express()
  app.use(helmet())
  app.use(cors({ origin: env.corsOrigin, credentials: true }))
  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: true }))
  app.use(cookieParser())
  app.use(morgan('tiny'))
  app.use(passport.initialize())
  app.use('/assets', express.static(path.join(__dirname, '../assets')))
  app.use('/api', router)
  app.use('/auth', authRouter)
  app.get('/health', (_, res) => res.json({ ok: true }))
  return app
}

module.exports = { createApp }
