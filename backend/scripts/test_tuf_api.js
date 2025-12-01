const fs = require('fs')

async function main() {
  const slug = 'strivers-a2z-dsa-course-sheet-2'
  const endpoints = [
    `https://takeuforward.org/api/sheets/${slug}`,
    `https://api.takeuforward.org/api/sheets/${slug}`,
    `https://takeuforward.org/api/v1/sheets/${slug}`,
    `https://api.takeuforward.org/api/v1/sheets/${slug}`,
    `https://takeuforward.org/data/${slug}.json`,
    `https://takeuforward.org/static/data/${slug}.json`,
    `https://takeuforward.org/strivers-a2z-dsa-course/${slug}/data.json`
  ]

  for (const url of endpoints) {
    try {
      console.log(`Trying ${url}...`)
      const r = await fetch(url)
      if (r.ok) {
        const ct = r.headers.get('content-type')
        if (ct && ct.includes('application/json')) {
            const data = await r.json()
            console.log(`SUCCESS: Found JSON at ${url}`)
            fs.writeFileSync('a2z_data.json', JSON.stringify(data, null, 2))
            return
        } else {
            console.log(`Failed ${url}: Content-Type ${ct}`)
        }
      } else {
        console.log(`Failed ${url}: ${r.status}`)
      }
    } catch (e) {
      console.log(`Error ${url}: ${e.message}`)
    }
  }
  console.log('All guesses failed.')
}

main()
