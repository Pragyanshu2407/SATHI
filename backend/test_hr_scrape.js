const { scrapeHackerrank } = require('./src/services/scraper');

async function test() {
    const handle = 'snehilsr91';
    console.log(`Testing HackerRank scrape for ${handle}...`);
    const result = await scrapeHackerrank(handle);
    console.log('Result:', JSON.stringify(result, null, 2));
}

test();
