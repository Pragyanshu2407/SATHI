const { Router } = require('express')
const { requireAuth } = require('../../security/auth')
const { prisma } = require('../../db/client')
const { z } = require('zod')

const socialRouter = Router()

socialRouter.post('/follow/:userId', requireAuth, async (req, res) => {
  const targetId = req.params.userId
  if (targetId === req.userId) return res.status(400).json({ error: 'invalid_target' })
  
  try {
    await prisma.$transaction(async (tx) => {
      // Create follow
      await tx.follow.create({ data: { followerId: req.userId, followingId: targetId } })
      
      // Create notification
      // Check if notification already exists to avoid spam (optional, but good practice)
      // For now, just create it.
      const actor = await tx.user.findUnique({ where: { id: req.userId }, select: { username: true } })
      await tx.notification.create({
        data: {
          userId: targetId,
          actorId: req.userId,
          type: 'FOLLOW',
          message: `${actor.username} started following you`,
        }
      })
    })
  } catch (e) {
    // Ignore unique constraint violation if already following
  }
  
  res.json({ ok: true })
})

socialRouter.post('/unfollow/:userId', requireAuth, async (req, res) => {
  const targetId = req.params.userId
  await prisma.follow.delete({ where: { followerId_followingId: { followerId: req.userId, followingId: targetId } } }).catch(() => {})
  res.json({ ok: true })
})

socialRouter.get('/feed', requireAuth, async (req, res) => {
  const following = await prisma.follow.findMany({ where: { followerId: req.userId } })
  const ids = [req.userId, ...following.map(f => f.followingId)]
  const posts = await prisma.post.findMany({ 
    where: { authorId: { in: ids } }, 
    orderBy: { createdAt: 'desc' }, 
    take: 50, 
    include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } } 
  })
  res.json({ posts })
})

socialRouter.post('/posts', requireAuth, async (req, res) => {
  const schema = z.object({ 
    content: z.string().min(1).max(1000),
    imageUrl: z.string().optional(),
    achievementTitle: z.string().optional(),
    achievementPlatform: z.string().optional()
  })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  
  const post = await prisma.post.create({ 
    data: { 
      authorId: req.userId, 
      content: parsed.data.content,
      imageUrl: parsed.data.imageUrl,
      achievementTitle: parsed.data.achievementTitle,
      achievementPlatform: parsed.data.achievementPlatform
    },
    include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } } }
  })
  res.json({ post })
})

// --- New Endpoints ---

// Get Notifications
socialRouter.get('/notifications', requireAuth, async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } } }
  })
  res.json({ notifications })
})

// Mark Notifications Read
socialRouter.post('/notifications/read', requireAuth, async (req, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.userId, read: false },
    data: { read: true }
  })
  res.json({ ok: true })
})

// Get Social Stats (Followers/Following counts + isFollowing status)
socialRouter.get('/users/:userId/social-stats', requireAuth, async (req, res) => {
  const targetId = req.params.userId
  const [followersCount, followingCount, isFollowing] = await Promise.all([
    prisma.follow.count({ where: { followingId: targetId } }),
    prisma.follow.count({ where: { followerId: targetId } }),
    prisma.follow.findUnique({ where: { followerId_followingId: { followerId: req.userId, followingId: targetId } } })
  ])
  
  res.json({ followersCount, followingCount, isFollowing: !!isFollowing })
})

// Get Followers
socialRouter.get('/users/:userId/followers', requireAuth, async (req, res) => {
  const followers = await prisma.follow.findMany({
    where: { followingId: req.params.userId },
    include: { follower: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    take: 50
  })
  res.json({ users: followers.map(f => f.follower) })
})

// Get Following
socialRouter.get('/users/:userId/following', requireAuth, async (req, res) => {
  const following = await prisma.follow.findMany({
    where: { followerId: req.params.userId },
    include: { following: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    take: 50
  })
  res.json({ users: following.map(f => f.following) })
})

module.exports = { socialRouter }
