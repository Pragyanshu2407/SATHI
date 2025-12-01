const { Router } = require('express')
const { requireAuth } = require('../../security/auth')
const { prisma } = require('../../db/client')
const { z } = require('zod')

const threadsRouter = Router()

// GET /threads - List threads (Inbox)
threadsRouter.get('/', requireAuth, async (req, res) => {
  const threads = await prisma.messageThread.findMany({
    where: {
      participants: { some: { userId: req.userId } },
      subject: { not: null } // Only threads with subjects
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true
            }
          }
        }
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1
      }
    },
    orderBy: { createdAt: 'desc' }
  })
  res.json({ threads })
})

// POST /threads - Create new thread
threadsRouter.post('/', requireAuth, async (req, res) => {
  const { recipientId, subject, content, imageUrl, problemId } = req.body
  
  if (!recipientId || !content) return res.status(400).json({ error: 'missing_fields' })
  if (recipientId === req.userId) return res.status(400).json({ error: 'cannot_message_self' })

  // Check recipient privacy settings
  const recipient = await prisma.user.findUnique({
    where: { id: recipientId },
    include: { profile: true }
  })

  if (!recipient) return res.status(404).json({ error: 'recipient_not_found' })

  if (recipient.profile && recipient.profile.threadMessages === false) {
    return res.status(403).json({ error: 'recipient_disabled_threads' })
  }

  // Create thread
  const thread = await prisma.messageThread.create({
    data: {
      subject,
      participants: {
        create: [
          { userId: req.userId },
          { userId: recipientId }
        ]
      },
      messages: {
        create: {
          senderId: req.userId,
          content,
          imageUrl,
          problemId,
          realtime: false
        }
      }
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true
            }
          }
        }
      },
      messages: {
        include: { problem: true }
      }
    }
  })

  // Create notification for recipient
  try {
    const actor = await prisma.user.findUnique({ where: { id: req.userId }, select: { username: true } })
    await prisma.notification.create({
      data: {
        userId: recipientId,
        actorId: req.userId,
        type: 'THREAD_NEW',
        message: `${actor.username} started a new thread: ${subject}`,
      }
    })
  } catch (e) {
    console.error('Failed to create notification', e)
  }

  res.json({ thread })
})

// GET /threads/:id - Get thread details
threadsRouter.get('/:id', requireAuth, async (req, res) => {
  const { id } = req.params

  const thread = await prisma.messageThread.findUnique({
    where: { id },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true
            }
          }
        }
      },
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true
            }
          },
          problem: true
        }
      }
    }
  })

  if (!thread) return res.status(404).json({ error: 'not_found' })

  const isParticipant = thread.participants.some(p => p.userId === req.userId)
  if (!isParticipant) return res.status(403).json({ error: 'forbidden' })

  res.json({ thread })
})

// POST /threads/:id/reply - Reply to thread
threadsRouter.post('/:id/reply', requireAuth, async (req, res) => {
  const { id } = req.params
  const { content, imageUrl, problemId } = req.body
  
  if (!content) return res.status(400).json({ error: 'missing_content' })

  const thread = await prisma.messageThread.findUnique({
    where: { id },
    include: { participants: true }
  })

  if (!thread) return res.status(404).json({ error: 'not_found' })

  const isParticipant = thread.participants.some(p => p.userId === req.userId)
  if (!isParticipant) return res.status(403).json({ error: 'forbidden' })

  const message = await prisma.message.create({
    data: {
      threadId: id,
      senderId: req.userId,
      content,
      imageUrl,
      problemId,
      realtime: false
    },
    include: {
      sender: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true
        }
      },
      problem: true
    }
  })

  // Create notifications for other participants
  try {
    const actor = await prisma.user.findUnique({ where: { id: req.userId }, select: { username: true } })
    const recipients = thread.participants.filter(p => p.userId !== req.userId)
    
    await Promise.all(recipients.map(p => 
      prisma.notification.create({
        data: {
          userId: p.userId,
          actorId: req.userId,
          type: 'THREAD_REPLY',
          message: `${actor.username} replied to thread: ${thread.subject || 'Conversation'}`,
        }
      })
    ))
  } catch (e) {
    console.error('Failed to create notification', e)
  }

  res.json({ message })
})

module.exports = { threadsRouter }
