const { Router } = require('express')
const { prisma } = require('../../db/client')
const {
  scrapeCodeforces,
  scrapeGfg,
  scrapeLeetcode,
  scrapeCodechef,
  scrapeAtCoder,
  scrapeHackerEarth,
  scrapeCodeStudio,
  scrapeCoderbyte
} = require('../../services/scraper')

const integrationsRouter = Router()

// Helper to handle scraper response
const handleScrape = async (res, scraperFn, handle) => {
  try {
    const data = await scraperFn(handle)
    // data is { username, problemsSolved, currentRating }
    res.json(data)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'integration_error' })
  }
}

integrationsRouter.get('/codeforces/:handle', (req, res) => handleScrape(res, scrapeCodeforces, req.params.handle))
integrationsRouter.get('/leetcode/:handle', (req, res) => handleScrape(res, scrapeLeetcode, req.params.handle))
integrationsRouter.get('/codechef/:handle', (req, res) => handleScrape(res, scrapeCodechef, req.params.handle))
integrationsRouter.get('/hackerearth/:handle', (req, res) => handleScrape(res, scrapeHackerEarth, req.params.handle))
integrationsRouter.get('/gfg/:handle', (req, res) => handleScrape(res, scrapeGfg, req.params.handle))
integrationsRouter.get('/atcoder/:handle', (req, res) => handleScrape(res, scrapeAtCoder, req.params.handle))
integrationsRouter.get('/code360/:handle', (req, res) => handleScrape(res, scrapeCodeStudio, req.params.handle))
integrationsRouter.get('/coderbyte/:handle', (req, res) => handleScrape(res, scrapeCoderbyte, req.params.handle))

// Save route - updates PlatformStat
// Expects: { userId, platform, username, problemsSolved, currentRating }
integrationsRouter.post('/save', async (req, res) => {
  try {
    const { userId, platform, username, problemsSolved, currentRating } = req.body
    
    if (!userId || !platform || !username) {
        return res.status(400).json({ error: 'invalid_input' })
    }

    // platform should be one of the enum values or string
    // We use the platform name from the request (e.g. 'CODEFORCES', 'ATCODER')
    
    const stat = await prisma.platformStat.upsert({
        where: {
            userId_platformName: {
                userId,
                platformName: platform
            }
        },
        update: {
            username,
            problemsSolved: problemsSolved || 0,
            currentRating: currentRating || null
        },
        create: {
            userId,
            platformName: platform,
            username,
            problemsSolved: problemsSolved || 0,
            currentRating: currentRating || null
        }
    })
    
    res.json({ stat })
  } catch (e) {
    console.error('Save error:', e)
    res.status(500).json({ error: 'save_failed' })
  }
})

module.exports = { integrationsRouter }
