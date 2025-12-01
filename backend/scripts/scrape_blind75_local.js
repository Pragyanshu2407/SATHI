const puppeteer = require('puppeteer');
const fs = require('fs');

async function scrape() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  console.log('Navigating to Blind 75 Sheet...');
  await page.goto('https://takeuforward.org/interviews/blind-75-leetcode-problems-detailed-video-solutions', {
    waitUntil: 'networkidle2',
    timeout: 60000
  });

  console.log('Extracting data...');
  const data = await page.evaluate(async () => {
    const data = [];
    const container = document.querySelector('.relative.flex.flex-col.flex-1.overflow-y-auto.overflow-x-hidden') || document.body;

    const getText = (el) => el ? el.innerText.trim() : '';
    
    // Find all Day buttons
    const allButtons = Array.from(container.querySelectorAll('button'));
    const dayButtons = allButtons.filter(b => b.innerText.includes('Day') || b.innerText.includes('Step'));

    for (const dayBtn of dayButtons) {
      const dayTitle = getText(dayBtn.querySelector('div > div') || dayBtn);
      const stepObj = { title: dayTitle, problems: [] };
      
      let dayContent = dayBtn.parentElement.nextElementSibling;
      
      if (dayContent) {
        const rows = Array.from(dayContent.querySelectorAll('tr'));
        
        rows.forEach(row => {
           if (row.querySelector('th')) return;
           
           const cells = row.querySelectorAll('td');
           if (cells.length < 6) return;

           // Col 2 (index 1): Problem Title
           const titleEl = cells[1].querySelector('a');
           if (!titleEl) return;
           let title = titleEl.innerText.trim();

           // Col 6 (index 5): Practice Link (LeetCode etc)
           const practiceLink = cells[5].querySelector('a');
           // Col 3 (index 2): TUF Plus Link
           const plusLink = cells[2].querySelector('a');
           // Col 5 (index 4): Free Resource Link (Article) - Index 4 based on debug HTML analysis
           // Wait, debug HTML row 1:
           // td 0: checkbox
           // td 1: title
           // td 2: Solve (Plus)
           // td 3: Editorial (Plus)
           // td 4: Free Resource (Editorial + YouTube)
           // td 5: Practice (LeetCode)
           
           const articleLink = cells[4].querySelector('a');

           let url = '';
           let platform = 'OTHER';

           if (practiceLink) {
               url = practiceLink.href;
               if (url.includes('leetcode.com')) platform = 'LEETCODE';
               else if (url.includes('naukri.com') || url.includes('codingninjas.com')) platform = 'CODINGNINJAS';
               else if (url.includes('geeksforgeeks.org')) platform = 'GFG';
               else if (url.includes('interviewbit.com')) platform = 'INTERVIEWBIT';
           } else if (plusLink) {
               url = plusLink.href;
               platform = 'TUF_PLUS';
           } else if (articleLink) {
               url = articleLink.href;
               platform = 'ARTICLE';
           }

           if (url) {
               stepObj.problems.push({ title, url, platform });
           }
        });
      }
      data.push(stepObj);
    }
    return data;
  });

  console.log(`Extracted ${data.length} days.`);
  const totalProblems = data.reduce((acc, day) => acc + day.problems.length, 0);
  console.log(`Total problems: ${totalProblems}`);

  const fs = require('fs');
  fs.writeFileSync('blind75_data.json', JSON.stringify(data, null, 2));
  console.log('Saved to blind75_data.json');

  await browser.close();
}

scrape().catch(console.error);
