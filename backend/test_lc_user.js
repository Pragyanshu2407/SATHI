const { scrapeLeetcode } = require('./src/services/scraper');

async function test() {
  const username = 'snehilsr91';
  console.log(`Testing LeetCode scraper for: ${username}`);
  
  try {
    const result = await scrapeLeetcode(username);
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error:', error);
  }
}

test();
