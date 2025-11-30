const jwt = require('jsonwebtoken')
const { env } = require('../config/env')

const requireAuth = (req, res, next) => {
  const h = req.headers.authorization
  if (!h) return res.status(401).json({ error: 'unauthorized' })
  const token = h.replace('Bearer ', '')
  try {
    const payload = jwt.verify(token, env.jwtSecret)
    req.userId = payload.sub
    req.user = { userId: payload.sub }
    next()
  } catch {
    res.status(401).json({ error: 'unauthorized' })
  }
}

module.exports = { requireAuth }
