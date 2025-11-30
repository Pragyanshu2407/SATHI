const { Router } = require('express')
const { requireAuth } = require('../../security/auth')
const { prisma } = require('../../db/client')
const { z } = require('zod')
const { emitToUser } = require('../../realtime/io')

const messagingRouter = Router()

messagingRouter.get('/threads', requireAuth, async (req, res) => {
  const threads = await prisma.messageThread.findMany({
    where: { participants: { some: { userId: req.userId } } },
    include: {
      participants: { include: { user: true } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1 }
    },
    orderBy: { createdAt: 'desc' }
  })
  res.json({ threads })
})

messagingRouter.post('/threads', requireAuth, async (req, res) => {
  const schema = z.object({ participants: z.array(z.string()).min(1), subject: z.string().optional() })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  const { participants, subject } = parsed.data
  const allParticipants = Array.from(new Set([...participants, req.userId]))
  const thread = await prisma.messageThread.create({ data: { subject, participants: { create: allParticipants.map(id => ({ userId: id })) } } })
  res.json({ thread })
})

messagingRouter.post('/threads/:threadId/messages', requireAuth, async (req, res) => {
  const schema = z.object({ content: z.string().min(1).max(2000) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  const { content } = parsed.data
  const threadId = req.params.threadId
  const thread = await prisma.messageThread.findUnique({ where: { id: threadId }, include: { participants: { include: { user: { include: { profile: true } } } } } })
  if (!thread) return res.status(404).json({ error: 'not_found' })
  const isParticipant = thread.participants.some(p => p.userId === req.userId)
  if (!isParticipant) return res.status(403).json({ error: 'forbidden' })
  const message = await prisma.message.create({ data: { threadId, senderId: req.userId, content } })
  for (const p of thread.participants) {
    if (p.userId === req.userId) continue
    const pref = p.user.profile
    if (pref && pref.realTimeChats) {
      emitToUser(p.userId, 'message', { threadId, message })
    }
  }
  res.json({ message })
})

module.exports = { messagingRouter }
