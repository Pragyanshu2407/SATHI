const { Router } = require('express')
const { prisma } = require('../../db/client')
const { syncProblems } = require('../../services/problems')
const { requireAuth } = require('../../security/auth')

const problemsRouter = Router()

problemsRouter.post('/sync', requireAuth, async (req, res) => {
  // In production, this should be restricted to admins or have rate limiting
  syncProblems().catch(e => console.error('Background sync failed:', e))
  res.json({ message: 'Sync started' })
})

problemsRouter.get('/topics', async (req, res) => {
  try {
    // efficient way to get distinct topics from array column in postgres
    const result = await prisma.$queryRaw`
      SELECT DISTINCT unnest(topics) as topic 
      FROM "Problem" 
      ORDER BY topic ASC
    `
    const topics = result.map(r => r.topic).filter(Boolean)
    res.json({ topics })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'fetch_failed' })
  }
})

problemsRouter.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit
    
    const { platform, difficulty, topic, search } = req.query

    const where = {}
    
    // Multi-select platform
    if (platform && platform !== 'ALL') {
      const platforms = platform.split(',').filter(Boolean)
      if (platforms.length > 0) {
        where.platform = { in: platforms }
      }
    }

    if (difficulty && difficulty !== 'ALL') {
      where.difficulty = difficulty
    }

    // Multi-select topic
    if (topic) {
      const topics = topic.split(',').filter(Boolean)
      if (topics.length > 0) {
        // Expand to include aliases for each topic
        const { getTopicAliases } = require('../../utils/topicNormalizer')
        const expandedTopics = topics.flatMap(t => getTopicAliases(t))
        where.topics = { hasSome: expandedTopics }
      }
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { externalId: { contains: search, mode: 'insensitive' } }
      ]
    }

    const [problems, total] = await Promise.all([
      prisma.problem.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { platform: 'desc' },
          { createdAt: 'desc' }
        ]
      }),
      prisma.problem.count({ where })
    ])

    res.json({
      problems,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'fetch_failed' })
  }
})

module.exports = { problemsRouter }
