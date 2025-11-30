const { scrapeGFGProblems } = require('./src/services/problems/gfg')
const { scrapeCodeChefProblems } = require('./src/services/problems/codechef')

async function test() {
  console.log('Testing GFG Scraper...')
  try {
    // Monkey patch fetch to log response
    const originalFetch = global.fetch
    global.fetch = async (...args) => {
      console.log('Fetching:', args[0])
      const res = await originalFetch(...args)
      if (args[0].includes('geeksforgeeks')) {
        const clone = res.clone()
        try {
          const text = await clone.text()
          console.log('GFG Response Preview:', text.substring(0, 500))
        } catch (e) {}
      }
      return res
    }

    // Try a different endpoint with headers
    const response = await fetch('https://practiceapi.geeksforgeeks.org/api/vr/explore/?page_number=1&page_size=20', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Referer': 'https://practice.geeksforgeeks.org/'
      }
    })
    const data = await response.json()
    console.log('GFG Explore Data:', JSON.stringify(data.results ? data.results[0] : data, null, 2))

    // Restore fetch
    global.fetch = originalFetch
    
    // Skip the actual scraper call for now as we are debugging the endpoint
    const gfg = [] 
    console.log(`GFG Fetched: ${gfg.length}`)
  } catch (e) {
    console.error('GFG Failed:', e)
  }

  console.log('\nTesting CodeChef Scraper...')
  try {
    // We need to see raw data inside the scraper, but we can't easily inject logging there without modifying the file.
    // I'll modify the scraper file temporarily or just trust the previous output that structure is wrong.
    // Let's modify the scraper to log raw data.
    const cc = await scrapeCodeChefProblems(5)
    console.log(`CodeChef Fetched: ${cc.length}`)
  } catch (e) {
    console.error('CodeChef Failed:', e)
  }
}

test()
