const { Router } = require('express')
const { requireAuth } = require('../../security/auth')
const { prisma } = require('../../db/client')
const { z } = require('zod')
const { env } = require('../../config/env')
const {
  scrapeCodeforces,
  scrapeLeetcode,
  scrapeCodechef,
  scrapeGfg,
  scrapeAtCoder,
  scrapeHackerEarth,
  scrapeCodeStudio,
  scrapeCoderbyte
} = require('../../services/scraper')

const userRouter = Router()

userRouter.get('/me', requireAuth, async (req, res) => {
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

userRouter.put('/me', requireAuth, async (req, res) => {
  const schema = z.object({
    displayName: z.string().min(1).optional(),
    bio: z.string().max(1000).optional(),
    avatarUrl: z.string().optional(),
    website: z.string().url().optional(),
    handles: z.object({
      codeforces: z.string().optional(),
      codechef: z.string().optional(),
      leetcode: z.string().optional(),
      atcoder: z.string().optional(),
      atcoder: z.string().optional(),
      hackerearth: z.string().optional(),
      gfg: z.string().optional(),
      code360: z.string().optional(),
      github: z.string().optional(),
      linkedin: z.string().optional(),
      twitter: z.string().optional(),
      coderbyte: z.string().optional()
    }).optional(),
    settings: z.object({
      realTimeChats: z.boolean().optional(),
      threadMessages: z.boolean().optional()
    }).optional()
    ,
    solved: z.object({
      codeforces: z.number().int().nonnegative().optional(),
      leetcode: z.number().int().nonnegative().optional(),
      codechef: z.number().int().nonnegative().optional(),
      gfg: z.number().int().nonnegative().optional(),
      gfg: z.number().int().nonnegative().optional(),
      code360: z.number().int().nonnegative().optional(),
      hackerearth: z.number().int().nonnegative().optional(),
      coderbyte: z.number().int().nonnegative().optional()
    }).optional()
  })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  const data = parsed.data
  if (data.displayName || data.avatarUrl) {
    await prisma.user.update({ where: { id: req.userId }, data: { displayName: data.displayName, avatarUrl: data.avatarUrl } })
  }
  const profileUpdate = {}
  if (data.bio) profileUpdate.bio = data.bio
  if (data.website) profileUpdate.website = data.website
  if (data.handles) Object.assign(profileUpdate, data.handles)
  if (data.settings) {
    if (typeof data.settings.realTimeChats === 'boolean') profileUpdate.realTimeChats = data.settings.realTimeChats
    if (typeof data.settings.threadMessages === 'boolean') profileUpdate.threadMessages = data.settings.threadMessages
  }
  if (data.solved) {
    if (typeof data.solved.codeforces === 'number') profileUpdate.codeforcesSolved = data.solved.codeforces
    if (typeof data.solved.leetcode === 'number') profileUpdate.leetcodeSolved = data.solved.leetcode
    if (typeof data.solved.codechef === 'number') profileUpdate.codechefSolved = data.solved.codechef
    if (typeof data.solved.gfg === 'number') profileUpdate.gfgSolved = data.solved.gfg
    if (typeof data.solved.gfg === 'number') profileUpdate.gfgSolved = data.solved.gfg
    if (typeof data.solved.code360 === 'number') profileUpdate.code360Solved = data.solved.code360
    if (typeof data.solved.hackerearth === 'number') profileUpdate.hackerearthSolved = data.solved.hackerearth
    if (typeof data.solved.coderbyte === 'number') profileUpdate.coderbyteSolved = data.solved.coderbyte
  }
  if (Object.keys(profileUpdate).length > 0) {
    await prisma.profile.update({ where: { userId: req.userId }, data: profileUpdate })
  }
  const user = await prisma.user.findUnique({ where: { id: req.userId }, include: { profile: true } })
  res.json({ user })
})

userRouter.post('/me/toggle', requireAuth, async (req, res) => {
  const schema = z.object({ key: z.enum(['realTimeChats', 'threadMessages']), value: z.boolean() })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  const { key, value } = parsed.data
  const profile = await prisma.profile.update({ where: { userId: req.userId }, data: { [key]: value } })
  res.json({ profile })
})

userRouter.post('/me/refresh-stats', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId }, include: { profile: true } })
    if (!user || !user.profile) return res.status(404).json({ error: 'profile_not_found' })

    const p = user.profile
    const tasks = []

    const updateStat = async (platformName, scraperFn, handle) => {
      try {
        const data = await scraperFn(handle)
        if (data) {
          await prisma.platformStat.upsert({
            where: { userId_platformName: { userId: user.id, platformName } },
            update: {
              username: handle,
              problemsSolved: data.problemsSolved || 0,
              currentRating: data.currentRating || null
            },
            create: {
              userId: user.id,
              platformName,
              username: handle,
              problemsSolved: data.problemsSolved || 0,
              currentRating: data.currentRating || null
            }
          })
        }
      } catch (e) {
        console.error(`Failed to refresh ${platformName} for ${user.username}:`, e)
      }
    }

    if (p.codeforces) tasks.push(updateStat('CODEFORCES', scrapeCodeforces, p.codeforces))
    if (p.leetcode) tasks.push(updateStat('LEETCODE', scrapeLeetcode, p.leetcode))
    if (p.codechef) tasks.push(updateStat('CODECHEF', scrapeCodechef, p.codechef))
    if (p.gfg) tasks.push(updateStat('GEEKSFORGEEKS', scrapeGfg, p.gfg))
    if (p.atcoder) tasks.push(updateStat('ATCODER', scrapeAtCoder, p.atcoder))
    if (p.hackerearth) tasks.push(updateStat('HACKEREARTH', scrapeHackerEarth, p.hackerearth))
    if (p.code360) tasks.push(updateStat('CODE360', scrapeCodeStudio, p.code360))
    if (p.coderbyte) tasks.push(updateStat('CODERBYTE', scrapeCoderbyte, p.coderbyte))

    await Promise.all(tasks)
    
    // Return updated user with stats
    const updatedUser = await prisma.user.findUnique({ 
      where: { id: req.userId }, 
      include: { 
        profile: true,
        platformStats: true
      } 
    })
    
    res.json({ user: updatedUser })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'refresh_failed' })
  }
})

module.exports = { userRouter }
userRouter.get('/leaderboard', async (req, res) => {
  const users = await prisma.user.findMany({
    include: {
      _count: { select: { posts: true, followers: true } },
      profile: true
    }
  })
  const base = `${req.protocol}://${req.get('host')}`
  const sumOverrides = (p) => [
    p.codeforcesSolved,
    p.leetcodeSolved,
    p.codechefSolved,
    p.gfgSolved,
    p.code360Solved,
    p.hackerearthSolved,
    p.coderbyteSolved
  ].filter(v => typeof v === 'number' && isFinite(v)).reduce((a, b) => a + (b || 0), 0)
  const fetchSolved = async (path) => {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 3500)
      const r = await fetch(`${base}${path}`, { signal: ctrl.signal })
      clearTimeout(t)
      const j = await r.json().catch(() => null)
      const v = j && j.solvedCount
      return (typeof v === 'number' && isFinite(v)) ? v : 0
    } catch { return 0 }
  }
  const rowsRaw = await Promise.all(users.map(async (u) => {
    const p = u.profile || {}
    let problems = sumOverrides(p)
    const tasks = []
    if (typeof p.codeforcesSolved !== 'number' && p.codeforces) tasks.push(fetchSolved(`/api/integrations/codeforces/${encodeURIComponent(p.codeforces)}`))
    if (typeof p.leetcodeSolved !== 'number' && p.leetcode) tasks.push(fetchSolved(`/api/integrations/leetcode/${encodeURIComponent(p.leetcode)}`))
    if (typeof p.codechefSolved !== 'number' && p.codechef) tasks.push(fetchSolved(`/api/integrations/codechef/${encodeURIComponent(p.codechef)}`))
    if (typeof p.gfgSolved !== 'number' && p.gfg) tasks.push(fetchSolved(`/api/integrations/gfg/${encodeURIComponent(p.gfg)}`))
    if (typeof p.code360Solved !== 'number' && p.code360) tasks.push(fetchSolved(`/api/integrations/code360/${encodeURIComponent(p.code360)}`))
    if (typeof p.hackerearthSolved !== 'number' && p.hackerearth) tasks.push(fetchSolved(`/api/integrations/hackerearth/${encodeURIComponent(p.hackerearth)}`))
    if (typeof p.coderbyteSolved !== 'number' && p.coderbyte) tasks.push(fetchSolved(`/api/integrations/coderbyte/${encodeURIComponent(p.coderbyte)}`))
    if (tasks.length) {
      const vals = await Promise.all(tasks)
      problems += vals.reduce((a, b) => a + (b || 0), 0)
    }
    return {
      user: { id: u.id, displayName: u.displayName, username: u.username, avatarUrl: u.avatarUrl },
      posts: u._count.posts || 0,
      followers: u._count.followers || 0,
      problems
    }
  }))
  const rowsSorted = rowsRaw
    .sort((a, b) => b.problems - a.problems || b.followers - a.followers || b.posts - a.posts)
    .map((row, i) => ({ rank: i + 1, ...row }))
    .slice(0, 100)
  res.json({ rows: rowsSorted })
})

userRouter.get('/:id', async (req, res) => {
  const id = req.params.id
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      profile: true,
      platformStats: true,
      _count: { select: { posts: true, followers: true, following: true } }
    }
  })
  if (!user) return res.status(404).json({ error: 'not_found' })
  res.json({ user })
})

userRouter.get('/by-username/:username', async (req, res) => {
  const username = req.params.username
  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      profile: true,
      platformStats: true,
      _count: { select: { posts: true, followers: true, following: true } }
    }
  })
  if (!user) return res.status(404).json({ error: 'not_found' })
  res.json({ user })
})

userRouter.put('/me/username', requireAuth, async (req, res) => {
  const schema = z.object({ username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'invalid_input' })
  const { username } = parsed.data
  const exists = await prisma.user.findUnique({ where: { username } })
  if (exists && exists.id !== req.userId) return res.status(409).json({ error: 'username_taken' })
  const user = await prisma.user.update({ where: { id: req.userId }, data: { username } })
  res.json({ user })
})

userRouter.delete('/wipe', async (req, res) => {
  if (env.nodeEnv !== 'development') return res.status(403).json({ error: 'forbidden' })
  try {
    await prisma.message.deleteMany({})
    await prisma.threadParticipant.deleteMany({})
    await prisma.messageThread.deleteMany({})
    await prisma.follow.deleteMany({})
    await prisma.post.deleteMany({})
    await prisma.integrationProfile.deleteMany({})
    await prisma.problemSolve?.deleteMany({}).catch(() => {})
    await prisma.contestParticipation?.deleteMany({}).catch(() => {})
    await prisma.profile.deleteMany({})
    await prisma.user.deleteMany({})
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ error: 'wipe_failed' })
  }
})
