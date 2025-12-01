const cron = require('node-cron')
const { prisma } = require('../db/client')
const {
  scrapeCodeforces,
  scrapeGfg,
  scrapeLeetcode,
  scrapeCodechef,
  scrapeAtCoder,
  scrapeHackerEarth,
  scrapeCodeStudio,
  scrapeCoderbyte
} = require('../services/scraper')

const SCRAPERS = {
  'LEETCODE': scrapeLeetcode,
  'CODEFORCES': scrapeCodeforces,
  'CODECHEF': scrapeCodechef,
  'HACKEREARTH': scrapeHackerEarth,
  'GEEKSFORGEEKS': scrapeGfg,
  'ATCODER': scrapeAtCoder,
  'CODE360': scrapeCodeStudio,
  'CODERBYTE': scrapeCoderbyte
}

async function fetchStatsForUser(userId) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true }
    })
    
    if (!user || !user.profile) return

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
              currentRating: data.currentRating || null,
              submissionHistory: data.submissionHistory || undefined,
              recentActivity: data.recentActivity || undefined,
              tagCounts: data.tagCounts || undefined
            },
            create: {
              userId: user.id,
              platformName,
              username: handle,
              problemsSolved: data.problemsSolved || 0,
              currentRating: data.currentRating || null,
              submissionHistory: data.submissionHistory || undefined,
              recentActivity: data.recentActivity || undefined,
              tagCounts: data.tagCounts || undefined
            }
          })
        }
      } catch (e) {
        console.error(`[StatsJob] Error updating ${platformName} for ${user.username}:`, e)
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
  } catch (e) {
    console.error(`[StatsJob] Error fetching stats for user ${userId}:`, e)
  }
}

async function runStatsJob() {
  console.log('[StatsJob] Starting scheduled stats fetch job...')
  try {
    const users = await prisma.user.findMany({ select: { id: true } })
    console.log(`[StatsJob] Found ${users.length} users to update.`)
    
    // Process in chunks to avoid overwhelming the server/APIs
    const CHUNK_SIZE = 5
    for (let i = 0; i < users.length; i += CHUNK_SIZE) {
      const chunk = users.slice(i, i + CHUNK_SIZE)
      await Promise.all(chunk.map(u => fetchStatsForUser(u.id)))
    }
    
    console.log('[StatsJob] Job completed.')
  } catch (e) {
    console.error('[StatsJob] Job failed:', e)
  }
}

function startStatsJob() {
  // Schedule for 00:00, 04:00, 08:00, 12:00, 16:00, 20:00 IST
  // IST is UTC+5:30. Cron runs on system time. Assuming system is UTC or we specify timezone.
  // node-cron supports timezone.
  
  cron.schedule('0 0,4,8,12,16,20 * * *', runStatsJob, {
    scheduled: true,
    timezone: "Asia/Kolkata"
  })
  
  console.log('[StatsJob] Cron job scheduled (Asia/Kolkata: 0,4,8,12,16,20)')
}

module.exports = { startStatsJob, fetchStatsForUser }
