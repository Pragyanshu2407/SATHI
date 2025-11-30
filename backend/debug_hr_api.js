async function debug() {
    const handle = 'snehilsr91';
    console.log(`Debugging HR API for: ${handle}`);

    try {
        const url = `https://www.hackerrank.com/rest/hackers/${encodeURIComponent(handle)}/profile`;
        console.log(`Fetching: ${url}`);
        const headers = { 
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json'
        };
        const r = await fetch(url, { headers });
        console.log(`Status: ${r.status}`);
        const t = await r.text();
        console.log(`Body: ${t}`);

    } catch (e) {
        console.error('Error:', e);
    }
}

debug();
