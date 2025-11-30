const { normalizeTopics } = require('../../utils/topicNormalizer')
const staticData = require('./gfg_data.json')

const scrapeGFGProblems = async () => {
  try {
    // API is protected/hard to access without specific batch slugs.
    // Using a curated list of popular problems for now to ensure availability.
    return staticData.map(p => {
      const normalized = normalizeTopics(p.topics)
      if (normalized.length === 0) {
        console.log('GFG Topic Normalization Failed for:', p.title, p.topics)
      }
      return {
        platform: 'GFG',
        externalId: p.id,
        title: p.title,
        url: p.url,
        difficulty: p.difficulty,
        rating: null,
        topics: normalized
      }
    })
  } catch (error) {
    console.error('GFG scraper error:', error)
    return []
  }
}

module.exports = { scrapeGFGProblems }
