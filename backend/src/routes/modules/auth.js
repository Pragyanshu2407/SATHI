const { Router } = require('express')
const { z } = require('zod')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { prisma } = require('../../db/client')
const { env } = require('../../config/env')
const { requireAuth } = require('../../security/auth')

const fs = require('fs')
const path = require('path')

const logError = (msg) => {
  const logPath = path.join(__dirname, '../../../../auth_debug.log')
  const timestamp = new Date().toISOString()
  fs.appendFileSync(logPath, `[${timestamp}] ${msg}\n`)
}

const authRouter = Router()

authRouter.post('/register', async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    username: z.string().min(3),
    displayName: z.string().min(1)
  })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  const { email, password, username, displayName } = parsed.data
  const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username }] } })
  if (existing) return res.status(409).json({ error: 'user_exists' })
  const hash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({ data: { email, passwordHash: hash, username, displayName, profile: { create: {} } } })
  const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '7d' })
  res.json({ token, user })
})

authRouter.post('/login', async (req, res) => {
  const schema = z.object({ identifier: z.string().min(3), password: z.string().min(8) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  const { identifier, password } = parsed.data
  const looksEmail = /@/.test(identifier)
  const where = looksEmail ? { email: identifier } : { username: identifier }
  const user = await prisma.user.findUnique({ 
    where, 
    include: { 
      profile: true,
      platformStats: true
    } 
  })
  if (!user || !user.passwordHash) {
    logError(`Login failed: User not found or no password hash for identifier: ${identifier}`)
    return res.status(401).json({ error: 'invalid_credentials' })
  }
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) {
    logError(`Login failed: Invalid password for identifier: ${identifier}`)
    return res.status(401).json({ error: 'invalid_credentials' })
  }
  const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '7d' })
  res.json({ token, user })
})

authRouter.get('/check-username', async (req, res) => {
  const username = (req.query.username || '').toString()
  if (!username || username.length < 3) return res.json({ available: false })
  const exists = await prisma.user.findUnique({ where: { username } })
  res.json({ available: !exists })
})

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ 
    where: { id: req.userId }, 
    include: { 
      profile: true,
      platformStats: true
    } 
  })
  if (!user) return res.status(404).json({ error: 'not_found' })
  res.json({ user })
})

authRouter.post('/logout', (req, res) => { res.json({ ok: true }) })



module.exports = { authRouter }
