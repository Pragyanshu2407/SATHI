const puppeteer = require('puppeteer');
const fs = require('fs');

async function scrape() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  console.log('Navigating...');
  await page.goto('https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/', {
    waitUntil: 'networkidle2',
    timeout: 60000
  });

  console.log('Expanding all sections...');
  // Expand Steps
  await page.evaluate(async () => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const stepButtons = buttons.filter(b => b.innerText.includes('Step'));
    for (const btn of stepButtons) {
      btn.click();
      await new Promise(r => setTimeout(r, 100)); // Small delay
    }
  });
  
  await new Promise(r => setTimeout(r, 5000)); // Wait for steps to expand

  // Expand Topics (Lecs)
  await page.evaluate(async () => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const lecButtons = buttons.filter(b => b.innerText.includes('Lec'));
    for (const btn of lecButtons) {
      btn.click();
      await new Promise(r => setTimeout(r, 100));
    }
  });

  await new Promise(r => setTimeout(r, 5000)); // Wait for topics to expand

  // Scroll to bottom to ensure lazy loading
  console.log('Scrolling...');
  await page.evaluate(async () => {
    const container = document.querySelector('.relative.flex.flex-col.flex-1.overflow-y-auto.overflow-x-hidden');
    if (container) {
      container.scrollTop = container.scrollHeight;
      await new Promise(r => setTimeout(r, 2000));
    }
  });

  // Expand Topics again (for lazy loaded ones)
  console.log('Expanding topics again...');
  await page.evaluate(async () => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const lecButtons = buttons.filter(b => b.innerText.includes('Lec'));
    for (const btn of lecButtons) {
      btn.click();
      await new Promise(r => setTimeout(r, 50));
    }
  });
  
  await new Promise(r => setTimeout(r, 5000));

  console.log('Extracting data...');
  const data = await page.evaluate(async () => {
    const data = [];
    const container = document.querySelector('.relative.flex.flex-col.flex-1.overflow-y-auto.overflow-x-hidden');
    if (!container) return { error: 'Container not found' };

    const getText = (el) => el ? el.innerText.trim() : '';
    
    // Find all Step buttons
    // We look for buttons that have "Step" in their text
    const allButtons = Array.from(container.querySelectorAll('button'));
    const stepButtons = allButtons.filter(b => b.innerText.includes('Step'));

    for (const stepBtn of stepButtons) {
      const stepTitle = getText(stepBtn.querySelector('div > div') || stepBtn);
      const stepObj = { title: stepTitle, topics: [] };
      
      // Step Content is the next sibling of the button's parent
      // Button parent: div.p-[12px]...
      // Content: div.text-sm...
      let stepContent = stepBtn.parentElement.nextElementSibling;
      
      if (stepContent) {
        // Find Topic buttons inside Step Content
        const topicButtons = Array.from(stepContent.querySelectorAll('button'));
        const lecButtons = topicButtons.filter(b => b.innerText.includes('Lec'));
        
        for (const topicBtn of lecButtons) {
          const topicTitle = getText(topicBtn.querySelector('div > div') || topicBtn);
          const topicObj = { title: topicTitle, problems: [] };
          
          // Topic Content is next sibling of topic button's parent
          let topicContent = topicBtn.parentElement.nextElementSibling;
          
          if (topicContent) {
            // Find rows in the table
            const rows = Array.from(topicContent.querySelectorAll('tr'));
            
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
               } else if (plusLink) {
                   url = plusLink.href;
                   platform = 'TUF_PLUS';
               } else if (articleLink) {
                   url = articleLink.href;
                   platform = 'ARTICLE';
               }

               if (url) {
                   topicObj.problems.push({ title, url, platform });
               }
            });
          }
          stepObj.topics.push(topicObj);
        }
      }
      data.push(stepObj);
    }
    return data;
  });

  console.log(`Extracted ${data.length} steps.`);
  const fs = require('fs');
  fs.writeFileSync('a2z_data.json', JSON.stringify(data, null, 2));
  console.log('Saved to a2z_data.json');

  await browser.close();
}

scrape().catch(console.error);
