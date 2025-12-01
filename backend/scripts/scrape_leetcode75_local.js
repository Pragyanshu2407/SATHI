const puppeteer = require('puppeteer');
const fs = require('fs');

async function scrape() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  // Set a realistic user agent to avoid bot detection
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

  console.log('Navigating to LeetCode 75 Sheet...');
  await page.goto('https://leetcode.com/studyplan/leetcode-75/', {
    waitUntil: 'networkidle2',
    timeout: 60000
  });

  // Wait for some content to load. LeetCode study plans usually have a list of problems.
  // We'll wait for something generic that looks like a problem row or a section header.
  console.log('Extracting data...');
  const data = await page.evaluate(() => {
    const data = [];
    // The sections are in divs with specific classes. 
    // We look for the container that holds the title and the list of problems.
    // Based on debug HTML, sections are `div.w-full.overflow-hidden.rounded-lg.border-[1.5px]`
    // But let's be more generic to catch them all.
    
    const sectionContainers = Array.from(document.querySelectorAll('div.w-full.overflow-hidden.rounded-lg'));

    for (const container of sectionContainers) {
        // Title is in the first child div, usually text-[12px]
        const titleEl = container.querySelector('div.text-\\[12px\\].font-medium');
        if (!titleEl) continue;
        
        const sectionTitle = titleEl.innerText.trim();
        const sectionObj = { title: sectionTitle, problems: [] };

        // Problems are in rows. The rows seem to have `flex flex-col border-b-[1.5px]`
        // Let's look for the rows within this container.
        // The rows are direct children of a container or nested?
        // In the debug HTML:
        // <div class="w-full overflow-hidden rounded-lg ...">
        //   <div class="flex h-10 items-center ...">Title</div>
        //   <div class="flex flex-col border-b-[1.5px] ...">Problem 1</div>
        //   <div class="flex flex-col border-b-[1.5px] ...">Problem 2</div>
        // </div>
        
        const problemRows = Array.from(container.querySelectorAll('div.flex.flex-col.border-b-\\[1\\.5px\\]'));
        
        for (const row of problemRows) {
            const titleDiv = row.querySelector('div.truncate');
            const linkEl = row.querySelector('a[href^="/problems/"]');
            const difficultyEl = row.querySelector('p.text-\\[14px\\]');

            if (titleDiv && linkEl) {
                const title = titleDiv.innerText.trim();
                const url = linkEl.href;
                let difficulty = 'Medium'; // Default
                
                if (difficultyEl) {
                    const diffText = difficultyEl.innerText.trim();
                    if (diffText === 'Easy') difficulty = 'Easy';
                    else if (diffText === 'Hard') difficulty = 'Hard';
                }

                sectionObj.problems.push({
                    title,
                    url,
                    difficulty,
                    platform: 'LEETCODE'
                });
            }
        }
        
        if (sectionObj.problems.length > 0) {
            data.push(sectionObj);
        }
    }
    return data;
  });

  console.log(`Extracted ${data.length} sections.`);
  const totalProblems = data.reduce((acc, sec) => acc + sec.problems.length, 0);
  console.log(`Total problems: ${totalProblems}`);

  const fs = require('fs');
  fs.writeFileSync('leetcode75_data.json', JSON.stringify(data, null, 2));
  console.log('Saved to leetcode75_data.json');

  await browser.close();
}

scrape().catch(console.error);
