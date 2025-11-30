// Native fetch used

const scrapeCodeChefProblems = async (limit = 500) => {
  try {
    // CodeChef doesn't have a simple "all problems" API that is public and stable.
    // We can try fetching from their practice page API or use a known endpoint.
    // Using a common endpoint for practice problems:
    const response = await fetch(`https://www.codechef.com/api/list/problems/practice?limit=${limit}&sort_by=difficulty_rating&sort_order=asc`)
    const data = await response.json()
    console.log('CodeChef Raw Data Sample:', JSON.stringify(data.data ? data.data[0] : data, null, 2))

    if (!data || !data.data) {
      throw new Error('Failed to fetch CodeChef problems')
    }

    // Fetch details for each problem to get tags
    // We'll process in batches to avoid overwhelming the API
    const problemsWithTags = []
    const batchSize = 10
    
    for (let i = 0; i < data.data.length; i += batchSize) {
      const batch = data.data.slice(i, i + batchSize)
      const batchPromises = batch.map(async (p) => {
        try {
          const code = p.code || p.problem_code
          const detailRes = await fetch(`https://www.codechef.com/api/contests/PRACTICE/problems/${code}`)
          const detail = await detailRes.json()
          const tags = detail.user_tags || []
          if (tags.length > 0) {
             console.log(`Fetched tags for ${code}:`, tags)
          } else {
             console.log(`No tags found for ${code}`)
          }
          
          let difficulty = 'MEDIUM'
          const rating = parseInt(p.difficulty_rating)
          if (rating) {
            if (rating < 1400) difficulty = 'EASY'
            else if (rating > 2000) difficulty = 'HARD'
          }

          return {
            platform: 'CODECHEF',
            externalId: code,
            title: p.name || p.problem_name,
            url: `https://www.codechef.com/problems/${code}`,
            difficulty,
            rating: rating || null,
            topics: normalizeTopics(tags)
          }
        } catch (e) {
          // Fallback if detail fetch fails
          const code = p.code || p.problem_code
          return {
            platform: 'CODECHEF',
            externalId: code,
            title: p.name || p.problem_name,
            url: `https://www.codechef.com/problems/${code}`,
            difficulty: 'MEDIUM',
            rating: parseInt(p.difficulty_rating) || null,
            topics: []
          }
        }
      })
      
      const results = await Promise.all(batchPromises)
      problemsWithTags.push(...results.filter(p => p.externalId))
      // Small delay between batches
      await new Promise(r => setTimeout(r, 1000))
    }

    return problemsWithTags
  } catch (error) {
    console.error('CodeChef scraper error:', error)
    return []
  }
}

module.exports = { scrapeCodeChefProblems }
