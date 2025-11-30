
// Native fetch is available in Node 18+

async function testLeetCode() {
  try {
    const query = `
      query topTwoContests {
        topTwoContests {
          title
          titleSlug
          startTime
          duration
          originStartTime
          isVirtual
        }
      }
    `;

    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      body: JSON.stringify({ query })
    });

    console.log('Status:', response.status);
    const text = await response.text();
    console.log('Body:', text.substring(0, 500)); // Print first 500 chars
  } catch (error) {
    console.error('Error:', error);
  }
}

testLeetCode();
