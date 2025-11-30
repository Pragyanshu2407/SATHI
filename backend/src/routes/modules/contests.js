const { Router } = require('express')

const contestsRouter = Router()

const jsdom = require("jsdom");
const { JSDOM } = jsdom;

contestsRouter.get('/upcoming', async (_req, res) => {
  try {
    const now = Date.now()
    const [cfData, ccData, acHtml, lcData] = await Promise.allSettled([
      fetch('https://codeforces.com/api/contest.list').then(r => r.json()),
      fetch('https://www.codechef.com/api/list/contests/all?sort_by=START&sorting_order=asc&offset=0&mode=all').then(r => r.json()),
      fetch('https://atcoder.jp/contests/').then(r => r.text()),
      fetch('https://leetcode.com/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        body: JSON.stringify({
          query: `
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
          `
        })
      }).then(r => r.json())
    ])

    let contests = []

    // Process Codeforces
    if (cfData.status === 'fulfilled' && cfData.value.status === 'OK') {
      const cfContests = cfData.value.result
        .filter(c => c.phase === 'BEFORE')
        .map(c => ({
          source: 'Codeforces',
          id: String(c.id),
          title: c.name,
          startTimeSeconds: c.startTimeSeconds,
          durationSeconds: c.durationSeconds,
          url: `https://codeforces.com/contests/${c.id}`,
          status: 'BEFORE'
        }))
      contests.push(...cfContests)
    }

    // Process LeetCode
    if (lcData.status === 'fulfilled' && lcData.value.data && lcData.value.data.topTwoContests) {
      const lcContests = lcData.value.data.topTwoContests
        .filter(c => !c.isVirtual) // Ensure we only show upcoming real contests if needed, though topTwo usually implies upcoming
        .map(c => ({
          source: 'LeetCode',
          id: c.titleSlug,
          title: c.title,
          startTimeSeconds: Math.floor(c.startTime),
          durationSeconds: c.duration,
          url: `https://leetcode.com/contest/${c.titleSlug}`,
          status: 'BEFORE'
        }))
      contests.push(...lcContests)
    }

    // Process CodeChef
    if (ccData.status === 'fulfilled' && ccData.value.future_contests) {
      const ccContests = ccData.value.future_contests.map(c => ({
        source: 'CodeChef',
        id: c.contest_code,
        title: c.contest_name,
        startTimeSeconds: Math.floor(new Date(c.contest_start_date_iso).getTime() / 1000),
        durationSeconds: parseInt(c.contest_duration) * 60,
        url: `https://www.codechef.com/${c.contest_code}`,
        status: 'BEFORE'
      }))
      contests.push(...ccContests)
    }

    // Process AtCoder
    if (acHtml.status === 'fulfilled') {
      try {
        const dom = new JSDOM(acHtml.value);
        const upcomingDiv = dom.window.document.getElementById('contest-table-upcoming');
        if (upcomingDiv) {
          const rows = upcomingDiv.querySelectorAll('tbody tr');
          rows.forEach(row => {
            const cols = row.querySelectorAll('td');
            if (cols.length >= 2) {
              const timeLink = cols[0].querySelector('a');
              const nameLink = cols[1].querySelector('a');
              if (timeLink && nameLink) {
                const timeStr = timeLink.href.split('iso=')[1]?.split('&')[0]; // 20251206T2100
                if (timeStr) {
                   // Parse ISO basic format: YYYYMMDDTHHMM
                   const year = timeStr.substring(0, 4);
                   const month = timeStr.substring(4, 6);
                   const day = timeStr.substring(6, 8);
                   const hour = timeStr.substring(9, 11);
                   const minute = timeStr.substring(11, 13);
                   const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:00+09:00`); // AtCoder is JST
                   
                   const durationStr = cols[2]?.textContent?.trim() || "00:00";
                   const [h, m] = durationStr.split(':').map(Number);
                   const durationSeconds = (h * 3600) + (m * 60);

                   contests.push({
                     source: 'AtCoder',
                     id: nameLink.href.split('/').pop(),
                     title: nameLink.textContent,
                     startTimeSeconds: Math.floor(date.getTime() / 1000),
                     durationSeconds: durationSeconds,
                     url: `https://atcoder.jp${nameLink.href}`,
                     status: 'BEFORE'
                   });
                }
              }
            }
          });
        }
      } catch (err) {
        console.error("AtCoder parse error:", err);
      }
    }

    // Sort by start time
    contests.sort((a, b) => a.startTimeSeconds - b.startTimeSeconds)

    res.json({ contests })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'contest_fetch_error' })
  }
})

module.exports = { contestsRouter }
