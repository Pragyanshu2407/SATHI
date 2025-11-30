async function test() {
  try {
    const response = await fetch('https://practiceapi.geeksforgeeks.org/api/vr/explore/?page_number=1&page_size=5', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    })
    const data = await response.json()
    console.log(JSON.stringify(data.results ? data.results[0] : data, null, 2))
  } catch (e) {
    console.error(e)
  }
}
test()
