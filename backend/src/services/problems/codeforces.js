const { normalizeTopics } = require('../../utils/topicNormalizer')

const scrapeCodeforcesProblems = async () => {
  try {
    const response = await fetch('https://codeforces.com/api/problemset.problems')
    const data = await response.json()

    if (data.status !== 'OK') {
      throw new Error('Failed to fetch Codeforces problems')
    }

    const problems = data.result.problems

    return problems.map(p => {
      let difficulty = 'MEDIUM'
      if (p.rating) {
        if (p.rating <= 1200) difficulty = 'EASY'
        else if (p.rating > 1600) difficulty = 'HARD'
      }

      return {
        platform: 'CODEFORCES',
        externalId: `${p.contestId}${p.index}`,
        title: p.name,
        url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
        difficulty,
        rating: p.rating,
        topics: normalizeTopics(p.tags)
      }
    })
  } catch (error) {
    console.error('Codeforces scraper error:', error)
    return []
  }
}

module.exports = { scrapeCodeforcesProblems }
