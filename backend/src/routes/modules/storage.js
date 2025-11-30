const { Router } = require('express')
const { requireAuth } = require('../../security/auth')
const fs = require('fs')
const path = require('path')

const storageRouter = Router()

const assetsDir = path.join(__dirname, '../../assets')
const isImage = (name) => /\.(png|jpg|jpeg|svg)$/i.test(name)

storageRouter.get('/avatars', requireAuth, async (req, res) => {
  try {
    const files = fs.readdirSync(assetsDir).filter(isImage)
    res.json({ files })
  } catch {
    res.status(500).json({ error: 'assets_unavailable' })
  }
})

storageRouter.post('/select-avatar', requireAuth, async (req, res) => {
  const file = req.body && req.body.file
  if (!file || !isImage(file)) return res.status(400).json({ error: 'invalid_file' })
  const fullPath = path.join(assetsDir, file)
  if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'not_found' })
  const { prisma } = require('../../db/client')
  await prisma.user.update({ where: { id: req.userId }, data: { avatarUrl: `/assets/${file}` } })
  const user = await prisma.user.findUnique({ where: { id: req.userId }, include: { profile: true } })
  res.json({ user })
})

module.exports = { storageRouter }
