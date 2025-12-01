const puppeteer = require('puppeteer');
const fs = require('fs');

async function scrape() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  console.log('Navigating to SDE Sheet...');
  await page.goto('https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems', {
    waitUntil: 'networkidle2',
    timeout: 60000
  });

  console.log('Extracting data...');
  const data = await page.evaluate(async () => {
    const data = [];
    // The container selector might be the same, or we can just search the document for buttons
    // The debug HTML showed the button is inside a div.p-[12px]...
    // Let's find the main container first to be safe, or just query all buttons.
    // In A2Z we used: .relative.flex.flex-col.flex-1.overflow-y-auto.overflow-x-hidden
    const container = document.querySelector('.relative.flex.flex-col.flex-1.overflow-y-auto.overflow-x-hidden') || document.body;

    const getText = (el) => el ? el.innerText.trim() : '';
    
    // Find all Day buttons
    const allButtons = Array.from(container.querySelectorAll('button'));
    const dayButtons = allButtons.filter(b => b.innerText.includes('Day'));

    for (const dayBtn of dayButtons) {
      const dayTitle = getText(dayBtn.querySelector('div > div') || dayBtn);
      // SDE Sheet structure: Day -> Problems (No nested topics like A2Z)
      // We will map "Day" to a "Section" in our DB.
      const stepObj = { title: dayTitle, problems: [] };
      
      // Day Content is the next sibling of the button's parent
      // Button parent: div.p-[12px]...
      // Content: div.text-sm...
      let dayContent = dayBtn.parentElement.nextElementSibling;
      
      if (dayContent) {
        // Find rows in the table
        const rows = Array.from(dayContent.querySelectorAll('tr'));
        
        rows.forEach(row => {
           // Skip header if it contains "Status" or "Problem" in th
           if (row.querySelector('th')) return;
           
           const cells = row.querySelectorAll('td');
           if (cells.length < 6) return; // Ensure enough columns

           // Col 2 (index 1): Problem Title
           const titleEl = cells[1].querySelector('a');
           if (!titleEl) return;
           let title = titleEl.innerText.trim();

           // Col 6 (index 5): Practice Link (LeetCode etc)
           const practiceLink = cells[5].querySelector('a');
           // Col 3 (index 2): TUF Plus Link
           const plusLink = cells[2].querySelector('a');
           // Col 2 (index 1): Article Link
           const articleLink = cells[1].querySelector('a');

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
  const fs = require('fs');
  fs.writeFileSync('sde_data.json', JSON.stringify(data, null, 2));
  console.log('Saved to sde_data.json');

  await browser.close();
}

scrape().catch(console.error);
