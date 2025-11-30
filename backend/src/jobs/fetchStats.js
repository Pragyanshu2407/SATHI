const { prisma } = require('../db/client')
const {
  scrapeCodeforces,
  scrapeGfg,
  scrapeLeetcode,
  scrapeCodechef,
  scrapeAtcoder,
  scrapeHackerEarth,
  scrapeCode360,
  scrapeCoderbyte
} = require('../services/scraper')

const INTERVAL_MS = 4 * 60 * 60 * 1000 // 4 hours

const SCRAPERS = {
  'LEETCODE': scrapeLeetcode,
  'CODEFORCES': scrapeCodeforces,
  'CODECHEF': scrapeCodechef,
  'HACKEREARTH': scrapeHackerEarth,
  'GEEKSFORGEEKS': scrapeGfg,
  'ATCODER': scrapeAtcoder,
  'CODE360': scrapeCode360,
  'CODERBYTE': scrapeCoderbyte
}

async function fetchStatsForUser(user) {
  // This function might be called manually or by the job.
  // We fetch all PlatformStats for this user.
  try {
    const stats = await prisma.platformStat.findMany({
        where: { userId: user.id }
    })

    for (const stat of stats) {
        const scraper = SCRAPERS[stat.platformName]
        if (!scraper) continue

        try {
            const data = await scraper(stat.username)
            // data: { username, problemsSolved, currentRating }
            
            // Only update if changed or if we want to refresh timestamp
            await prisma.platformStat.update({
                where: { id: stat.id },
                data: {
                    problemsSolved: data.problemsSolved,
                    currentRating: data.currentRating
                }
            })
        } catch (e) {
            console.error(`[StatsJob] Error updating ${stat.platformName} for ${user.username}:`, e)
        }
    }
  } catch (e) {
    console.error(`[StatsJob] Error fetching stats for user ${user.id}:`, e)
  }
}

async function runStatsJob() {
  console.log('[StatsJob] Starting stats fetch job...')
  try {
    // We can iterate over all PlatformStats directly
    const stats = await prisma.platformStat.findMany()
    
    for (const stat of stats) {
        const scraper = SCRAPERS[stat.platformName]
        if (!scraper) continue

        try {
            const data = await scraper(stat.username)
            
            await prisma.platformStat.update({
                where: { id: stat.id },
                data: {
                    problemsSolved: data.problemsSolved,
                    currentRating: data.currentRating
                }
            })
        } catch (e) {
            console.error(`[StatsJob] Error updating ${stat.platformName} for user ${stat.userId}:`, e)
        }
    }
    console.log('[StatsJob] Job completed.')
  } catch (e) {
    console.error('[StatsJob] Job failed:', e)
  }
}

function startStatsJob() {
  runStatsJob()
  setInterval(runStatsJob, INTERVAL_MS)
}

module.exports = { startStatsJob, fetchStatsForUser }
