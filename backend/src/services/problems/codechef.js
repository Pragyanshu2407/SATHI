// Native fetch used

const scrapeCodeChefProblems = async (limit = 100) => {
  try {
    // CodeChef doesn't have a simple "all problems" API that is public and stable.
    // We can try fetching from their practice page API or use a known endpoint.
    // Using a common endpoint for practice problems:
    const response = await fetch(`https://www.codechef.com/api/list/problems/practice?limit=${limit}&sort_by=difficulty_rating&sort_order=asc`)
    const data = await response.json()

    if (!data || !data.data) {
      throw new Error('Failed to fetch CodeChef problems')
    }

    return data.data.map(p => {
      let difficulty = 'MEDIUM'
      const rating = parseInt(p.difficulty_rating)
      if (rating) {
        if (rating < 1400) difficulty = 'EASY'
        else if (rating > 2000) difficulty = 'HARD'
      }

      return {
        platform: 'CODECHEF',
        externalId: p.problem_code,
        title: p.problem_name,
        url: `https://www.codechef.com/problems/${p.problem_code}`,
        difficulty,
        rating: rating || null,
        topics: p.tags || []
      }
    })
  } catch (error) {
    console.error('CodeChef scraper error:', error)
    return []
  }
}

module.exports = { scrapeCodeChefProblems }
