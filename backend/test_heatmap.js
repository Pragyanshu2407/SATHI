// const fetch = require('node-fetch') // Using global fetch

const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json'
}

async function getLeetCodeHeatmap(username) {
  console.log(`Fetching LeetCode for ${username}...`)
  const query = `query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      submissionCalendar
    }
  }`
  try {
    const resp = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ operationName: 'getUserProfile', variables: { username }, query })
    })
    const data = await resp.json()
    const calendar = JSON.parse(data.data.matchedUser.submissionCalendar)
    console.log('LeetCode Data (Sample):', Object.entries(calendar).slice(0, 5))
    return calendar
  } catch (e) {
    console.error('LeetCode Error:', e.message)
  }
}

async function getCodeforcesHeatmap(username) {
  console.log(`Fetching Codeforces for ${username}...`)
  try {
    const resp = await fetch(`https://codeforces.com/api/user.status?handle=${username}&from=1&count=10000`)
    const data = await resp.json()
    if (data.status !== 'OK') throw new Error(data.comment)
    
    const heatmap = {}
    data.result.forEach(sub => {
      const date = new Date(sub.creationTimeSeconds * 1000).toISOString().split('T')[0]
      heatmap[date] = (heatmap[date] || 0) + 1
    })
    console.log('Codeforces Data (Sample):', Object.entries(heatmap).slice(0, 5))
    return heatmap
  } catch (e) {
    console.error('Codeforces Error:', e.message)
  }
}

const fs = require('fs')

async function getCodeChefHeatmap(username) {
  console.log(`Fetching CodeChef for ${username}...`)
  try {
    const resp = await fetch(`https://www.codechef.com/users/${username}`)
    const html = await resp.text()
    fs.writeFileSync('debug_cc.html', html)
    console.log('Saved debug_cc.html')
  } catch (e) {
    console.error('CodeChef Error:', e.message)
  }
}

async function getGfgHeatmap(username) {
  console.log(`Fetching GFG for ${username}...`)
  try {
    // Try alternative API endpoints
    const endpoints = [
        `https://practiceapi.geeksforgeeks.org/api/v1/user/problems/submissions/${username}/`,
        `https://practiceapi.geeksforgeeks.org/api/v1/user/submission-stats/${username}/`,
        `https://practiceapi.geeksforgeeks.org/api/v1/user/${username}/submissions/`
    ]
    
    for (const url of endpoints) {
        try {
            console.log(`Trying ${url}...`)
            const r = await fetch(url)
            if (r.ok) {
                const d = await r.json()
                console.log(`Success! Data from ${url}:`, d ? 'Found' : 'Empty')
                return
            } else {
                console.log(`Failed ${url}: ${r.status}`)
            }
        } catch (e) {
            console.log(`Error ${url}: ${e.message}`)
        }
    }
  } catch (e) {
    console.error('GFG Error:', e.message)
  }
}

async function main() {
  await getCodeChefHeatmap('snehilsr91')
  await getGfgHeatmap('snehilsr91')
}

main()
