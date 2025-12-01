
// backend/src/services/scraper.js

const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
}

async function fetchHtml(url) {
  try {
    const r = await fetch(url, { headers })
    if (!r.ok) return null
    return await r.text()
  } catch (e) {
    console.error(`Fetch error for ${url}:`, e)
    return null
  }
}

async function fetchJson(url) {
  try {
    const r = await fetch(url, { headers: { ...headers, 'Accept': 'application/json' } })
    if (!r.ok) return null
    return await r.json()
  } catch (e) {
    console.error(`Fetch error for ${url}:`, e)
    return null
  }
}

// 1. LeetCode
async function scrapeLeetcode(username) {
  try {
    const query = `query getProfileAndContest($username: String!) {\n  matchedUser(username: $username) {\n    username\n    submitStats { acSubmissionNum { difficulty count submissions } }\n  }\n  userContestRanking(username: $username) {\n    rating\n    globalRanking\n  }\n}`
    const resp = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ operationName: 'getProfileAndContest', variables: { username }, query })
    })
    const data = await resp.json()
    const u = data?.data?.matchedUser
    const cr = data?.data?.userContestRanking
    
    let solved = 0
    if (u?.submitStats?.acSubmissionNum) {
      const all = u.submitStats.acSubmissionNum.find(x => x.difficulty === 'All')
      solved = all ? all.count : 0
    }
    
    const history = await getLeetCodeHeatmap(username)
    
    // Recent Activity
    let recentActivity = []
    if (u?.submitStats?.acSubmissionNum) {
        // We can't get recent submissions from the previous query easily without another query or field
        // But we can try to get it if available in matchedUser
        // Actually, let's add a separate query or update the existing one if possible.
        // The 'getUserProfile' query usually has recentSubmissionList
    }
    
    // Let's do a separate quick fetch for recent submissions if needed, or just use what we have.
    // We need a new query for recent submissions
    const recentQuery = `query getRecent($username: String!) { recentAcSubmissionList(username: $username, limit: 5) { title titleSlug timestamp } }`
    try {
        const rResp = await fetch('https://leetcode.com/graphql', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify({ query: recentQuery, variables: { username } })
        })
        const rData = await rResp.json()
        if (rData?.data?.recentAcSubmissionList) {
            recentActivity = rData.data.recentAcSubmissionList.map(s => ({
                title: s.title,
                titleSlug: s.titleSlug,
                timestamp: s.timestamp,
                platform: 'LeetCode',
                type: 'Accepted'
            }))
        }
    } catch (e) {
        // ignore
    }

    // Tag Counts (Skills)
    let tagCounts = {}
    const skillQuery = `query skillStats($username: String!) { matchedUser(username: $username) { tagProblemCounts { advanced { tagName problemsSolved } intermediate { tagName problemsSolved } fundamental { tagName problemsSolved } } } }`
    try {
        const sResp = await fetch('https://leetcode.com/graphql', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify({ query: skillQuery, variables: { username } })
        })
        const sData = await sResp.json()
        const tpc = sData?.data?.matchedUser?.tagProblemCounts
        if (tpc) {
            const process = (list) => {
                if (list) list.forEach(item => {
                    tagCounts[item.tagName] = item.problemsSolved
                })
            }
            process(tpc.advanced)
            process(tpc.intermediate)
            process(tpc.fundamental)
        }
    } catch (e) {
        // ignore
    }

    return {
      username,
      problemsSolved: solved,
      currentRating: cr?.rating ? Math.round(cr.rating) : null,
      submissionHistory: history,
      recentActivity,
      tagCounts
    }
  } catch (e) {
    return { username, problemsSolved: 0, currentRating: null }
  }
}

// 2. Codeforces
async function scrapeCodeforces(username) {
  try {
    // Rating
    const info = await fetchJson(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(username)}`)
    const user = info?.result?.[0]
    const rating = user?.rating || null

    // Solved (using submissions API as established)
    const status = await fetchJson(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(username)}&from=1&count=10000`)
    let solved = 0
    if (status?.result) {
      const unique = new Set()
      status.result.forEach(s => {
        if (s.verdict === 'OK' && s.problem?.contestId && s.problem?.index) {
          unique.add(`${s.problem.contestId}-${s.problem.index}`)
        }
      })
      solved = unique.size
    }

    const history = await getCodeforcesHeatmap(username)

    // Recent Activity (already fetched in getCodeforcesHeatmap but we didn't return it)
    // Let's just fetch it again or refactor. 
    // getCodeforcesHeatmap calls user.status. We can reuse that logic if we refactor, but for now let's just do it here or inside getCodeforcesHeatmap?
    // Better to do it here to keep getCodeforcesHeatmap focused.
    // Actually, we can just call the API again, it's cheap.
    
    let recentActivity = []
    try {
        const rResp = await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(username)}&from=1&count=5`)
        const rData = await rResp.json()
        if (rData.status === 'OK') {
            recentActivity = rData.result.map(s => ({
                title: `${s.problem.index}. ${s.problem.name}`,
                timestamp: s.creationTimeSeconds,
                platform: 'Codeforces',
                type: s.verdict === 'OK' ? 'Accepted' : 'Participated' // Simplified
            }))
        }
    } catch (e) {}

    return { username, problemsSolved: solved, currentRating: rating, submissionHistory: history, recentActivity }
  } catch (e) {
    return { username, problemsSolved: 0, currentRating: null }
  }
}

// 3. CodeChef
async function scrapeCodechef(username) {
  const html = await fetchHtml(`https://www.codechef.com/users/${encodeURIComponent(username)}`)
  if (!html) return { username, problemsSolved: 0, currentRating: null }

  let solved = 0
  let rating = null

  // Try to find rating in the rating-number class or Rating Graph context
  const mRating = html.match(/class="rating-number"[^>]*?>(\d+)/i) || html.match(/Rating\s*Graph.*?\[(\d+)/s) || html.match(/Current\s*Rating[^\d]*(\d+)/i)
  if (mRating) rating = parseInt(mRating[1], 10)

  // Solved count
  const mSolved = html.match(/Fully\s*Solved[^\d]*(\d+)/i) || html.match(/Problems\s*Solved[^\d]*(\d+)/i) || html.match(/Total\s*Problems\s*Solved\s*:\s*(\d+)/i)
  if (mSolved) solved = parseInt(mSolved[1], 10)

  // Heatmap
  const history = await getCodeChefHeatmap(username)

  return { username, problemsSolved: solved, currentRating: rating, submissionHistory: history }
}

// 4. HackerEarth
async function scrapeHackerEarth(username) {
  // User specified URL: https://www.hackerearth.com/@<username>/
  const html = await fetchHtml(`https://www.hackerearth.com/@${encodeURIComponent(username)}`)
  if (!html) return { username, problemsSolved: 0, currentRating: null }

  let solved = 0
  let rating = null

  // User specified regex: /(\d+)\s*problems\s*solved/i
  // And selector logic: .numerical_value or .value before "Problems Solved"
  const mSolved = html.match(/(\d+)\s*problems\s*solved/i) || html.match(/class=["']numerical_value["'][^>]*?>(\d+)/i) || html.match(/class=["']value["'][^>]*?>(\d+)/i)
  if (mSolved) solved = parseInt(mSolved[1], 10)

  return { username, problemsSolved: solved, currentRating: rating }
}

// 5. GeeksforGeeks
async function scrapeGfg(username) {
  // User specified URL: https://auth.geeksforgeeks.org/user/<username>/practice/
  const html = await fetchHtml(`https://auth.geeksforgeeks.org/user/${encodeURIComponent(username)}/practice/`)
  if (!html) return { username, problemsSolved: 0, currentRating: null }

  let solved = 0
  
  // 1. Try user specified regex/selector (for rendered HTML)
  // Regex: /Problems\s*Solved[^0-9]*([0-9]+)/i
  const mSolved = html.match(/Problems\s*Solved[^0-9]*([0-9]+)/i) || html.match(/class=["']score_card_value["'][^>]*?>(\d+)/i)
  
  if (mSolved) {
    solved = parseInt(mSolved[1], 10)
  } else {
    // 2. Fallback: Parse JSON in script tag (found in raw HTML inspection)
    // "total_problems_solved":28 or \"total_problems_solved\":28
    const mJson = html.match(/\\?"total_problems_solved\\?"\s*:\s*(\d+)/i)
    if (mJson) solved = parseInt(mJson[1], 10)
  }

  return { username, problemsSolved: solved, currentRating: null }
}

// 6. AtCoder
async function scrapeAtCoder(username) {
  const html = await fetchHtml(`https://atcoder.jp/users/${encodeURIComponent(username)}`)
  if (!html) return { username, problemsSolved: 0, currentRating: null }

  let rating = null
  const mRating = html.match(/Rating\s*<\/th>\s*<td[^>]*?>\s*<span[^>]*?>(\d+)/i) || html.match(/Rating[^\d]*(\d+)/i)
  if (mRating) rating = parseInt(mRating[1], 10)

  // Fetch problems solved from kenkoooo API
  const kenkoooo = await fetchJson(`https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${encodeURIComponent(username)}`)
  let solved = 0
  if (kenkoooo && kenkoooo.count) {
    solved = kenkoooo.count
  }

  return { username, problemsSolved: solved, currentRating: rating }
}

// 7. CodeStudio (Code360)
async function scrapeCodeStudio(username) {
  const html = await fetchHtml(`https://www.naukri.com/code360/profile/${encodeURIComponent(username)}`)
  if (!html) return { username, problemsSolved: 0, currentRating: null }

  let solved = 0
  const mSolved = html.match(/Problems\s*Solved\s*:\s*(\d+)/i) || html.match(/class="value"[^>]*?>(\d+)/i)
  if (mSolved) solved = parseInt(mSolved[1], 10)

  return { username, problemsSolved: solved, currentRating: null }
}

// 8. Coderbyte
async function scrapeCoderbyte(username) {
  const html = await fetchHtml(`https://coderbyte.com/profile/${encodeURIComponent(username)}`)
  if (!html) return { username, problemsSolved: 0, currentRating: null }

  let solved = 0
  // Coderbyte puts data in window.__profileInfo
  const mSolved = html.match(/"challenges_completed"\s*:\s*"(\d+)"/i) || html.match(/challengesCompleted\s*:\s*(\d+)/i) || html.match(/Completed\s*:\s*(\d+)/i)
  if (mSolved) solved = parseInt(mSolved[1], 10)

  return { username, problemsSolved: solved, currentRating: null }
}

// Heatmap Fetching

async function getLeetCodeHeatmap(username) {
  try {
    const query = `query getUserProfile($username: String!) {
      matchedUser(username: $username) {
        submissionCalendar
      }
    }`
    const resp = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ operationName: 'getUserProfile', variables: { username }, query })
    })
    const data = await resp.json()
    if (!data?.data?.matchedUser?.submissionCalendar) return {}
    return JSON.parse(data.data.matchedUser.submissionCalendar)
  } catch (e) {
    console.error(`LeetCode heatmap error for ${username}:`, e.message)
    return {}
  }
}

async function getCodeforcesHeatmap(username) {
  try {
    const resp = await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(username)}&from=1&count=10000`)
    const data = await resp.json()
    if (data.status !== 'OK') return {}
    
    const heatmap = {}
    data.result.forEach(sub => {
      const date = new Date(sub.creationTimeSeconds * 1000).toISOString().split('T')[0]
      // Convert date to timestamp (seconds) for consistency if needed, or keep as YYYY-MM-DD
      // LeetCode uses unix timestamp (seconds). Let's standardize on Unix Timestamp (seconds) keys (stringified)
      // Actually LeetCode returns specific timestamps.
      // Let's return a map of { timestamp: count } where timestamp is start of day?
      // LeetCode returns { "1733097600": 3 }.
      
      // For Codeforces, let's just count per day and convert that day to a timestamp
      // But wait, LeetCode's timestamps are just the submission time normalized? 
      // "submissionCalendar": "{\"1729382400\": 1, ...}"
      // 1729382400 is 2024-10-20T00:00:00.000Z. So it is start of day UTC.
      
      const dayStart = new Date(sub.creationTimeSeconds * 1000)
      dayStart.setUTCHours(0, 0, 0, 0)
      const ts = Math.floor(dayStart.getTime() / 1000).toString()
      
      heatmap[ts] = (heatmap[ts] || 0) + 1
    })
    return heatmap
  } catch (e) {
    console.error(`Codeforces heatmap error for ${username}:`, e.message)
    return {}
  }
}

async function getCodeChefHeatmap(username) {
  try {
    const resp = await fetch(`https://www.codechef.com/users/${encodeURIComponent(username)}`, { headers })
    const html = await resp.text()
    const match = html.match(/var\s+user_daily_submission_stats\s*=\s*(\[[^;]+\])/)
    if (match) {
      const data = JSON.parse(match[1])
      // Data is [{ "date": "2024-5-4", "value": 30 }, ...]
      const heatmap = {}
      data.forEach(item => {
        // Parse date "2024-5-4"
        const parts = item.date.split('-')
        const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])) // Month is 0-indexed
        const ts = Math.floor(date.getTime() / 1000).toString()
        heatmap[ts] = item.value
      })
      return heatmap
    }
    return {}
  } catch (e) {
    console.error(`CodeChef heatmap error for ${username}:`, e.message)
    return {}
  }
}


async function getLeetCodeDailyProblem() {
  try {
    const query = `
      query questionOfToday {
        activeDailyCodingChallengeQuestion {
          date
          link
          question {
            title
            titleSlug
            difficulty
          }
        }
      }
    `
    const resp = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ query })
    })
    
    const data = await resp.json()
    const q = data?.data?.activeDailyCodingChallengeQuestion
    if (!q) return null

    return {
      title: q.question.title,
      titleSlug: q.question.titleSlug,
      difficulty: q.question.difficulty.toUpperCase(),
      url: `https://leetcode.com${q.link}`,
      date: q.date
    }
  } catch (e) {
    console.error('LeetCode daily error:', e)
    return null
  }
}

module.exports = {
  scrapeLeetcode,
  scrapeCodeforces,
  scrapeCodechef,
  scrapeHackerEarth,
  scrapeGfg,
  scrapeAtCoder,
  scrapeCodeStudio,
  scrapeCoderbyte,
  getLeetCodeHeatmap,
  getCodeforcesHeatmap,
  getCodeChefHeatmap,
  getLeetCodeDailyProblem
}
