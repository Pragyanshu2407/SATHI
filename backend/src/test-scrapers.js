const { scrapeCodechef, scrapeGfg, scrapeHackerEarth, scrapeCoderbyte } = require('./services/scraper');

async function test() {
  console.log('Testing CodeChef...');
  const cc = await scrapeCodechef('snehilsr91');
  console.log('CodeChef:', cc);

  console.log('Testing GeeksforGeeks...');
  const gfg = await scrapeGfg('snehilsr91');
  console.log('GeeksforGeeks:', gfg);

  console.log('Testing HackerEarth...');
  const he = await scrapeHackerEarth('snehilsr91');
  console.log('HackerEarth:', he);

  console.log('Testing Coderbyte...');
  const cb = await scrapeCoderbyte('snehilsr91');
  console.log('Coderbyte:', cb);
}

test();
