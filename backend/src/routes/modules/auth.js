const { Router } = require('express')
const { z } = require('zod')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { prisma } = require('../../db/client')
const { env } = require('../../config/env')
const { requireAuth } = require('../../security/auth')
const passport = require('passport')
const { oauthEnabled } = require('../../security/passport')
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

authRouter.get('/google', (req, res, next) => {
  if (!oauthEnabled.google) return res.status(501).json({ error: 'oauth_disabled' })
  const redirect = (req.query.redirect || '').toString()
  if (redirect) res.cookie('return_to', redirect, { httpOnly: false })
  return (passport.authenticate('google', { scope: ['profile', 'email'], session: false }))(req, res, next)
})
authRouter.get('/google/callback', (req, res, next) => {
  return passport.authenticate('google', { session: false }, (err, user) => {
    const returnTo = req.cookies.return_to || env.corsOrigin[0]
    const redirectUrl = new URL(returnTo)
    if (err || !user) {
      redirectUrl.hash = `error=oauth_failed`
      return res.redirect(redirectUrl.toString())
    }
    const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '7d' })
    const needUsername = user && user.oauthNew ? 'needUsername=1' : ''
    redirectUrl.hash = `token=${encodeURIComponent(token)}${needUsername ? '&'+needUsername : ''}`
    return res.redirect(redirectUrl.toString())
  })(req, res, next)
})

authRouter.get('/failure', (req, res) => {
  const redirectUrl = new URL(req.cookies.return_to || env.corsOrigin[0])
  redirectUrl.searchParams.set('error', 'oauth_failed')
  res.redirect(redirectUrl.toString())
})

authRouter.get('/github', (req, res, next) => {
  if (!oauthEnabled.github) return res.status(501).json({ error: 'oauth_disabled' })
  const redirect = (req.query.redirect || '').toString()
  if (redirect) res.cookie('return_to', redirect, { httpOnly: false })
  return (passport.authenticate('github', { scope: ['user:email'], session: false }))(req, res, next)
})
authRouter.get('/github/callback', (req, res, next) => {
  return passport.authenticate('github', { session: false }, (err, user) => {
    const returnTo = req.cookies.return_to || env.corsOrigin[0]
    const redirectUrl = new URL(returnTo)
    if (err || !user) {
      redirectUrl.hash = `error=oauth_failed`
      return res.redirect(redirectUrl.toString())
    }
    const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '7d' })
    const needUsername = user && user.oauthNew ? 'needUsername=1' : ''
    redirectUrl.hash = `token=${encodeURIComponent(token)}${needUsername ? '&'+needUsername : ''}`
    return res.redirect(redirectUrl.toString())
  })(req, res, next)
})

module.exports = { authRouter }
