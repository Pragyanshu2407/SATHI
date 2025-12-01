const express = require('express')
const { prisma } = require('../../db/client')
const { requireAuth } = require('../../security/auth')

const router = express.Router()

// Get all sheets
router.get('/sheets', requireAuth, async (req, res) => {
  try {
    const sheets = await prisma.sheet.findMany({
      where: {
        AND: [
          req.query.filter === 'popular' ? { type: 'SYSTEM' } : {},
          req.query.filter === 'global' ? { isPublic: true, type: 'USER' } : {},
          req.query.filter === 'my_sheets' ? { authorId: req.user.userId } : {},
          req.query.filter === 'followed' ? { followers: { some: { userId: req.user.userId } } } : {},
          // Default 'all' or no filter: (SYSTEM) OR (Public) OR (My Sheets) OR (Followed)
          (!req.query.filter || req.query.filter === 'all') ? {
            OR: [
              { type: 'SYSTEM' },
              { isPublic: true },
              { authorId: req.user.userId },
              { followers: { some: { userId: req.user.userId } } }
            ]
          } : {}
        ]
      },
      include: {
        author: {
          select: { username: true, displayName: true, avatarUrl: true }
        },
        _count: {
          select: { problems: true, followers: true }
        },
        userProgress: {
          where: { userId: req.user.userId },
          select: { completedProblems: true }
        },
        followers: {
          where: { userId: req.user.userId },
          select: { id: true }
        }
      },
      orderBy: [
        { type: 'asc' },
        { isPublic: 'desc' },
        { followers: { _count: 'desc' } }
      ]
    })

    const formatted = sheets.map(s => {
      const total = s._count.problems
      const completed = s.userProgress[0]?.completedProblems.length || 0
      return {
        ...s,
        progress: total > 0 ? Math.round((completed / total) * 100) : 0,
        completedCount: completed,
        totalCount: total,
        followersCount: s._count.followers,
        isFollowing: s.followers.length > 0
      }
    })

    res.json(formatted)
  } catch (error) {
    console.error('Get sheets error:', error)
    res.status(500).json({ error: 'Failed to fetch sheets' })
  }
})

// Get single sheet details
router.get('/sheets/:id', requireAuth, async (req, res) => {
  try {
    const sheet = await prisma.sheet.findUnique({
      where: { id: req.params.id },
      include: {
        author: {
          select: { username: true, displayName: true, avatarUrl: true }
        },
        sections: {
          orderBy: { order: 'asc' }
        },
        problems: {
          include: {
            problem: true
          },
          orderBy: { order: 'asc' }
        },
        userProgress: {
          where: { userId: req.user.userId }
        },
        followers: {
          where: { userId: req.user.userId }
        },
        _count: {
          select: { followers: true }
        }
      }
    })

    if (!sheet) return res.status(404).json({ error: 'Sheet not found' })

    if (!sheet.isPublic && sheet.type !== 'SYSTEM' && sheet.authorId !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' })
    }

    const completedSet = new Set(sheet.userProgress[0]?.completedProblems || [])
    
    // Group problems by section
    const problemsBySection = {} // sectionId -> problems[]
    const ungroupedProblems = []

    sheet.problems.forEach(sp => {
      const p = {
        ...sp.problem,
        sheetProblemId: sp.id, // Add this
        order: sp.order,
        category: sp.category,
        isSolved: completedSet.has(sp.problemId)
      }
      if (sp.sectionId) {
        if (!problemsBySection[sp.sectionId]) problemsBySection[sp.sectionId] = []
        problemsBySection[sp.sectionId].push(p)
      } else {
        ungroupedProblems.push(p)
      }
    })

    const sections = sheet.sections.map(s => ({
      ...s,
      problems: problemsBySection[s.id] || []
    }))

    res.json({
      ...sheet,
      sections,
      ungroupedProblems,
      completedCount: completedSet.size,
      totalCount: sheet.problems.length,
      progress: sheet.problems.length > 0 ? Math.round((completedSet.size / sheet.problems.length) * 100) : 0,
      followersCount: sheet._count.followers,
      isFollowing: sheet.followers.length > 0
    })
  } catch (error) {
    console.error('Get sheet detail error:', error)
    res.status(500).json({ error: 'Failed to fetch sheet details' })
  }
})

// Follow/Unfollow sheet
router.post('/sheets/:id/follow', requireAuth, async (req, res) => {
  try {
    const sheetId = req.params.id
    const userId = req.user.userId

    const existing = await prisma.userSheetFollow.findUnique({
      where: { userId_sheetId: { userId, sheetId } }
    })

    if (existing) {
      await prisma.userSheetFollow.delete({
        where: { id: existing.id }
      })
      res.json({ following: false })
    } else {
      await prisma.userSheetFollow.create({
        data: { userId, sheetId }
      })
      res.json({ following: true })
    }
  } catch (error) {
    console.error('Follow sheet error:', error)
    res.status(500).json({ error: 'Failed to follow sheet' })
  }
})

// Create custom sheet
router.post('/sheets', requireAuth, async (req, res) => {
  try {
    const { title, description, isPublic, sections, ungroupedProblems } = req.body
    if (!title) return res.status(400).json({ error: 'Title is required' })

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Sheet
      const sheet = await tx.sheet.create({
        data: {
          title,
          description,
          isPublic: isPublic || false,
          authorId: req.user.userId,
          type: 'USER'
        }
      })

      let problemOrder = 0

      // 2. Create Sections and their problems
      if (sections && Array.isArray(sections)) {
        for (const [index, sectionData] of sections.entries()) {
          const section = await tx.sheetSection.create({
            data: {
              sheetId: sheet.id,
              title: sectionData.title,
              order: index
            }
          })

          if (sectionData.problems && Array.isArray(sectionData.problems)) {
            for (const problemId of sectionData.problems) {
              await tx.sheetProblem.create({
                data: {
                  sheetId: sheet.id,
                  sectionId: section.id,
                  problemId: problemId,
                  order: problemOrder++
                }
              })
            }
          }
        }
      }

      // 3. Create Ungrouped Problems
      if (ungroupedProblems && Array.isArray(ungroupedProblems)) {
        for (const problemId of ungroupedProblems) {
          await tx.sheetProblem.create({
            data: {
              sheetId: sheet.id,
              problemId: problemId,
              order: problemOrder++
            }
          })
        }
      }

      return sheet
    })

    res.json(result)
  } catch (error) {
    console.error('Create sheet error:', error)
    res.status(500).json({ error: 'Failed to create sheet' })
  }
})

// Create section
router.post('/sheets/:id/sections', requireAuth, async (req, res) => {
  try {
    const sheetId = req.params.id
    const { title } = req.body
    
    const sheet = await prisma.sheet.findUnique({ where: { id: sheetId } })
    if (!sheet) return res.status(404).json({ error: 'Sheet not found' })
    if (sheet.authorId !== req.user.userId) return res.status(403).json({ error: 'Not authorized' })

    const lastSection = await prisma.sheetSection.findFirst({
      where: { sheetId },
      orderBy: { order: 'desc' }
    })
    const order = (lastSection?.order || 0) + 1

    const section = await prisma.sheetSection.create({
      data: { sheetId, title, order }
    })

    res.json(section)
  } catch (error) {
    console.error('Create section error:', error)
    res.status(500).json({ error: 'Failed to create section' })
  }
})

// Add problems to sheet (updated for sections)
router.post('/sheets/:id/problems', requireAuth, async (req, res) => {
  try {
    const { problemIds, sectionId, category } = req.body // Array of problem IDs
    const sheetId = req.params.id

    const sheet = await prisma.sheet.findUnique({ where: { id: sheetId } })
    if (!sheet) return res.status(404).json({ error: 'Sheet not found' })
    if (sheet.authorId !== req.user.userId) return res.status(403).json({ error: 'Not authorized' })

    // Get current max order in the target scope (sheet or section)
    // Actually, order is global per sheet usually, or per section?
    // Schema has `order` in `SheetProblem`.
    // Let's just append to the end of the sheet for simplicity, or end of section.
    // If sectionId is provided, we should probably find max order in that section?
    // But `SheetProblem` order is unique per sheet usually?
    // Schema: `@@unique([sheetId, order])`? No, `@@unique([sheetId, problemId])`.
    // Order is just an Int.
    
    const lastProblem = await prisma.sheetProblem.findFirst({
      where: { sheetId },
      orderBy: { order: 'desc' }
    })
    let nextOrder = (lastProblem?.order || 0) + 1

    const created = []
    for (const problemId of problemIds) {
      // Allow duplicates as per schema design (no unique constraint)
      const sp = await prisma.sheetProblem.create({
        data: {
          sheetId,
          problemId,
          sectionId: sectionId || null,
          category: category || null,
          order: nextOrder++
        }
      })
      created.push(sp)
    }

    res.json({ added: created.length })
  } catch (error) {
    console.error('Add problems error:', error)
    res.status(500).json({ error: 'Failed to add problems' })
  }
})

// Mark problem as completed (for manual tracking or sync)
// Actually, sync should update this automatically?
// For now, let's allow manual toggle
router.post('/sheets/:id/toggle/:problemId', requireAuth, async (req, res) => {
  try {
    const { id: sheetId, problemId } = req.params
    
    // Find or create progress
    let progress = await prisma.userSheetProgress.findUnique({
      where: { userId_sheetId: { userId: req.user.userId, sheetId } }
    })

    if (!progress) {
      progress = await prisma.userSheetProgress.create({
        data: {
          userId: req.user.userId,
          sheetId,
          completedProblems: []
        }
      })
    }

    let completed = progress.completedProblems
    if (completed.includes(problemId)) {
      completed = completed.filter(id => id !== problemId)
    } else {
      completed.push(problemId)
    }

    await prisma.userSheetProgress.update({
      where: { id: progress.id },
      data: { completedProblems: completed, lastAccessedAt: new Date() }
    })

    res.json({ completed: completed.includes(problemId) })
  } catch (error) {
    console.error('Toggle progress error:', error)
    res.status(500).json({ error: 'Failed to update progress' })
  }
})

// Update sheet
router.put('/sheets/:id', requireAuth, async (req, res) => {
  try {
    const { title, description, isPublic } = req.body
    const sheet = await prisma.sheet.findUnique({ where: { id: req.params.id } })
    
    if (!sheet) return res.status(404).json({ error: 'Sheet not found' })
    if (sheet.authorId !== req.user.userId) return res.status(403).json({ error: 'Not authorized' })

    const updated = await prisma.sheet.update({
      where: { id: req.params.id },
      data: { title, description, isPublic }
    })
    res.json(updated)
  } catch (error) {
    console.error('Update sheet error:', error)
    res.status(500).json({ error: 'Failed to update sheet' })
  }
})

// Delete sheet
router.delete('/sheets/:id', requireAuth, async (req, res) => {
  try {
    const sheet = await prisma.sheet.findUnique({ where: { id: req.params.id } })
    if (!sheet) return res.status(404).json({ error: 'Sheet not found' })
    if (sheet.authorId !== req.user.userId) return res.status(403).json({ error: 'Not authorized' })

    // Cascade delete is handled by Prisma schema for sections/problems if configured, 
    // but let's check. Schema says `onDelete: Cascade` for `SheetSection` and `SheetProblem` (relation to Sheet).
    // So deleting sheet is enough.
    await prisma.sheet.delete({ where: { id: req.params.id } })
    res.json({ success: true })
  } catch (error) {
    console.error('Delete sheet error:', error)
    res.status(500).json({ error: 'Failed to delete sheet' })
  }
})

// Delete section
router.delete('/sheets/:id/sections/:sectionId', requireAuth, async (req, res) => {
  try {
    const { id: sheetId, sectionId } = req.params
    const sheet = await prisma.sheet.findUnique({ where: { id: sheetId } })
    if (!sheet) return res.status(404).json({ error: 'Sheet not found' })
    if (sheet.authorId !== req.user.userId) return res.status(403).json({ error: 'Not authorized' })

    // Delete section. Problems in this section need to be handled.
    // Schema: `SheetProblem` -> `section` relation does NOT have cascade.
    // We should delete the problems in this section first.
    await prisma.sheetProblem.deleteMany({
      where: { sectionId }
    })

    await prisma.sheetSection.delete({ where: { id: sectionId } })
    res.json({ success: true })
  } catch (error) {
    console.error('Delete section error:', error)
    res.status(500).json({ error: 'Failed to delete section' })
  }
})

// Remove problem from sheet
router.delete('/sheets/:id/problems/:sheetProblemId', requireAuth, async (req, res) => {
  try {
    const { id: sheetId, sheetProblemId } = req.params
    const sheet = await prisma.sheet.findUnique({ where: { id: sheetId } })
    if (!sheet) return res.status(404).json({ error: 'Sheet not found' })
    if (sheet.authorId !== req.user.userId) return res.status(403).json({ error: 'Not authorized' })

    await prisma.sheetProblem.delete({ where: { id: sheetProblemId } })
    res.json({ success: true })
  } catch (error) {
    console.error('Delete problem error:', error)
    res.status(500).json({ error: 'Failed to delete problem' })
  }
})

// Search problems
router.get('/problems/search', requireAuth, async (req, res) => {
  try {
    const { q } = req.query
    if (!q || q.length < 2) return res.json([])

    const problems = await prisma.problem.findMany({
      where: {
        title: { contains: q, mode: 'insensitive' }
      },
      take: 20
    })
    res.json(problems)
  } catch (error) {
    console.error('Search problems error:', error)
    res.status(500).json({ error: 'Failed to search problems' })
  }
})



// AI Suggestor / Daily Recommendations
router.get('/ai/suggest', requireAuth, async (req, res) => {
  try {
    // 1. Get today's date in IST (UTC+5:30)
    const now = new Date()
    const istOffset = 5.5 * 60 * 60 * 1000
    const istDate = new Date(now.getTime() + istOffset)
    const dateStr = istDate.toISOString().split('T')[0]

    // 2. Check if daily challenge exists
    let challenge = await prisma.dailyChallenge.findUnique({
      where: { date: dateStr },
      include: { items: { include: { problem: true } } }
    })

    if (!challenge) {
      // 3. Generate new challenge
      const { getLeetCodeDailyProblem } = require('../../services/scraper')
      
      // a. Fetch LC Daily
      const lcDaily = await getLeetCodeDailyProblem()
      let lcProblemId = null
      
      if (lcDaily) {
        // Find or create LC problem
        let p = await prisma.problem.findUnique({
          where: { platform_externalId: { platform: 'LEETCODE', externalId: lcDaily.titleSlug } }
        })
        if (!p) {
          p = await prisma.problem.create({
            data: {
              platform: 'LEETCODE',
              externalId: lcDaily.titleSlug,
              title: lcDaily.title,
              url: lcDaily.url,
              difficulty: lcDaily.difficulty,
              topics: []
            }
          })
        }
        lcProblemId = p.id
      }

      // b. Fetch random problems
      // 1 Easy, 2 Medium, 1 Hard OR CF<2000, 1 CF>2000
      const getRandom = async (where, count) => {
        const total = await prisma.problem.count({ where })
        if (total === 0) return []
        const skip = Math.max(0, Math.floor(Math.random() * total) - count)
        return prisma.problem.findMany({ where, take: count, skip })
      }

      const easy = await getRandom({ difficulty: 'EASY' }, 1)
      const medium = await getRandom({ difficulty: 'MEDIUM' }, 2)
      
      // Hard or CF < 2000
      const hardOrCfLow = Math.random() > 0.5 
        ? await getRandom({ difficulty: 'HARD' }, 1)
        : await getRandom({ platform: 'CODEFORCES', rating: { lt: 2000 } }, 1)

      // CF > 2000
      const cfHigh = await getRandom({ platform: 'CODEFORCES', rating: { gt: 2000 } }, 1)

      const selectedProblems = [
        ...easy,
        ...medium,
        ...hardOrCfLow,
        ...cfHigh
      ].filter(p => p.id !== lcProblemId) // Avoid duplicate if LC daily is picked randomly

      // Create Challenge
      challenge = await prisma.dailyChallenge.create({
        data: {
          date: dateStr,
          items: {
            create: [
              ...(lcProblemId ? [{ problemId: lcProblemId, isLeetCodeDaily: true }] : []),
              ...selectedProblems.map(p => ({ problemId: p.id, isLeetCodeDaily: false }))
            ]
          }
        },
        include: { items: { include: { problem: true } } }
      })
    }

    // Format response
    const suggestions = challenge.items.map(item => ({
      ...item.problem,
      isLeetCodeDaily: item.isLeetCodeDaily
    }))

    res.json(suggestions)
  } catch (error) {
    console.error('Daily suggest error:', error)
    // Fallback to random if DB fails (e.g. schema not updated yet)
    try {
      const suggestions = await prisma.problem.findMany({
        where: { difficulty: 'EASY' },
        take: 6
      })
      res.json(suggestions)
    } catch (e) {
      res.status(500).json({ error: 'Failed to get suggestions' })
    }
  }
})

const studyRouter = router
module.exports = { studyRouter }
