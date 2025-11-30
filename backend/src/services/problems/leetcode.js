// Native fetch used

const scrapeLeetCodeProblems = async (limit = 500) => {
  try {
    const query = `
      query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
        problemsetQuestionList: questionList(
          categorySlug: $categorySlug
          limit: $limit
          skip: $skip
          filters: $filters
        ) {
          total: totalNum
          questions: data {
            acRate
            difficulty
            freqBar
            frontendQuestionId: questionFrontendId
            isFavor
            paidOnly: isPaidOnly
            status
            title
            titleSlug
            topicTags {
              name
              id
              slug
            }
            hasSolution
            hasVideoSolution
          }
        }
      }
    `

    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      body: JSON.stringify({
        query,
        variables: {
          categorySlug: "",
          skip: 0,
          limit: limit,
          filters: {}
        }
      })
    })

    const data = await response.json()
    
    if (!data.data || !data.data.problemsetQuestionList) {
      throw new Error('Failed to fetch LeetCode problems')
    }

    return data.data.problemsetQuestionList.questions.map(q => ({
      platform: 'LEETCODE',
      externalId: q.titleSlug,
      title: q.title,
      url: `https://leetcode.com/problems/${q.titleSlug}/`,
      difficulty: q.difficulty.toUpperCase(), // Easy, Medium, Hard -> EASY, MEDIUM, HARD
      rating: null, // LeetCode doesn't expose numeric rating easily
      topics: q.topicTags.map(t => t.name)
    }))
  } catch (error) {
    console.error('LeetCode scraper error:', error)
    return []
  }
}

module.exports = { scrapeLeetCodeProblems }
