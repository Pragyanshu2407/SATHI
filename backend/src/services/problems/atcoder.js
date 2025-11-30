// Native fetch used

const scrapeAtCoderProblems = async () => {
  try {
    // Using Kenkoooo's Problem Solver API which is the standard for AtCoder tools
    const response = await fetch('https://kenkoooo.com/atcoder/resources/problems.json')
    const problems = await response.json()
    
    // Also fetch difficulty estimates
    const difficultyResponse = await fetch('https://kenkoooo.com/atcoder/resources/problem-models.json')
    const difficultyModels = await difficultyResponse.json()

    return problems.map(p => {
      const model = difficultyModels[p.id]
      let difficulty = 'MEDIUM'
      let rating = null

      if (model && model.difficulty) {
        rating = model.difficulty
        if (rating < 800) difficulty = 'EASY'
        else if (rating > 1600) difficulty = 'HARD'
      }

      return {
        platform: 'ATCODER',
        externalId: p.id,
        title: p.title,
        url: `https://atcoder.jp/contests/${p.contest_id}/tasks/${p.id}`,
        difficulty,
        rating: rating,
        topics: [] // AtCoder doesn't provide official tags in this API
      }
    }).slice(0, 1000) // Limit to 1000 for now to avoid DB overload
  } catch (error) {
    console.error('AtCoder scraper error:', error)
    return []
  }
}

module.exports = { scrapeAtCoderProblems }
