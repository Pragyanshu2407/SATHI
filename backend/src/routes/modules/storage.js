const { Router } = require('express')
const { requireAuth } = require('../../security/auth')
const fs = require('fs')
const path = require('path')

const storageRouter = Router()

const assetsDir = path.join(__dirname, '../../assets')
if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true })

const isImage = (name) => /\.(png|jpg|jpeg|svg|gif|webp)$/i.test(name)

storageRouter.post('/upload', requireAuth, (req, res) => {
  if (!req.files || !req.files.file) return res.status(400).json({ error: 'no_file' })
  const file = req.files.file
  const ext = path.extname(file.name)
  if (!isImage(file.name)) return res.status(400).json({ error: 'invalid_type' })
  
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}${ext}`
  const uploadPath = path.join(assetsDir, fileName)
  
  file.mv(uploadPath, (err) => {
    if (err) return res.status(500).json({ error: 'upload_failed' })
    res.json({ url: `/assets/${fileName}` })
  })
})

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
