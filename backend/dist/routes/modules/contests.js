"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contestsRouter = void 0;
const express_1 = require("express");
exports.contestsRouter = (0, express_1.Router)();
exports.contestsRouter.get('/upcoming', async (_req, res) => {
    try {
        const cfResp = await fetch('https://codeforces.com/api/contest.list');
        const cfJson = await cfResp.json();
        let cfUpcoming = [];
        if (cfJson.status === 'OK') {
            cfUpcoming = cfJson.result.filter((c) => c.phase === 'BEFORE').map((c) => ({
                source: 'CODEFORCES',
                id: String(c.id),
                title: c.name,
                startTimeSeconds: c.startTimeSeconds,
                durationSeconds: c.durationSeconds,
                url: `https://codeforces.com/contests/${c.id}`
            }));
        }
        res.json({ contests: [...cfUpcoming] });
    }
    catch {
        res.status(500).json({ error: 'contest_fetch_error' });
    }
});
