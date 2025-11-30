const { scrapeCodeforcesProblems } = require('./codeforces')
const { scrapeLeetCodeProblems } = require('./leetcode')
const { scrapeCodeChefProblems } = require('./codechef')
const { scrapeAtCoderProblems } = require('./atcoder')
const { scrapeGenericProblems } = require('./generic')
const { prisma } = require('../../db/client')

const syncProblems = async () => {
  console.log('Starting problems sync...')
  
  const scrapers = [
    { name: 'CODEFORCES', fn: scrapeCodeforcesProblems },
    { name: 'LEETCODE', fn: scrapeLeetCodeProblems },
    { name: 'CODECHEF', fn: scrapeCodeChefProblems },
    { name: 'ATCODER', fn: scrapeAtCoderProblems },
    { name: 'GFG', fn: () => scrapeGenericProblems('GFG') },
    { name: 'HACKEREARTH', fn: () => scrapeGenericProblems('HACKEREARTH') },
    { name: 'CODE360', fn: () => scrapeGenericProblems('CODE360') },
    { name: 'CODERBYTE', fn: () => scrapeGenericProblems('CODERBYTE') }
  ]

  for (const scraper of scrapers) {
    try {
      console.log(`Scraping ${scraper.name}...`)
      const problems = await scraper.fn()
      console.log(`Fetched ${problems.length} problems from ${scraper.name}`)

      if (problems.length > 0) {
        // Upsert in batches
        const batchSize = 100
        for (let i = 0; i < problems.length; i += batchSize) {
          const batch = problems.slice(i, i + batchSize)
          await Promise.all(batch.map(p => 
            prisma.problem.upsert({
              where: {
                platform_externalId: {
                  platform: p.platform,
                  externalId: p.externalId
                }
              },
              update: {
                title: p.title,
                url: p.url,
                difficulty: p.difficulty,
                rating: p.rating,
                topics: p.topics
              },
              create: p
            })
          ))
        }
        console.log(`Synced ${problems.length} problems from ${scraper.name}`)
      }
    } catch (e) {
      console.error(`Failed to sync ${scraper.name}:`, e)
    }
  }
  console.log('Problems sync complete')
}

module.exports = { syncProblems }
