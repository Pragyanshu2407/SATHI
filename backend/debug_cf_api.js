async function debug() {
    const handle = 'snehilsr91';
    console.log(`Debugging CF API for: ${handle}`);

    try {
        const infoUrl = `https://codeforces.com/api/user.info?handles=${handle}`;
        console.log(`Fetching: ${infoUrl}`);
        const r1 = await fetch(infoUrl);
        console.log(`Info Status: ${r1.status}`);
        const t1 = await r1.text();
        console.log(`Info Body: ${t1}`);

        const statusUrl = `https://codeforces.com/api/user.status?handle=${handle}&from=1&count=10`;
        console.log(`Fetching: ${statusUrl}`);
        const r2 = await fetch(statusUrl);
        console.log(`Status Status: ${r2.status}`);
        const t2 = await r2.text();
        console.log(`Status Body: ${t2}`);

    } catch (e) {
        console.error('Error:', e);
    }
}

debug();
