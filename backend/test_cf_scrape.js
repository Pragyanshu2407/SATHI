const { scrapeCodeforces } = require('./src/services/scraper');

async function test() {
    const handle = 'snehilsr91';
    console.log(`Testing Codeforces scrape for ${handle}...`);
    const result = await scrapeCodeforces(handle);
    console.log('Result:', JSON.stringify(result, null, 2));
}

test();
