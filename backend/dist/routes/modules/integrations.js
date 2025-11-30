"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.integrationsRouter = void 0;
const express_1 = require("express");
const client_1 = require("../../db/client");
const zod_1 = require("zod");
exports.integrationsRouter = (0, express_1.Router)();
exports.integrationsRouter.get('/codeforces/:handle', async (req, res) => {
    const handle = req.params.handle;
    try {
        const [infoResp, statusResp] = await Promise.all([
            fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`),
            fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=1000`)
        ]);
        const info = await infoResp.json();
        const status = await statusResp.json();
        if (info.status !== 'OK')
            return res.status(404).json({ error: 'not_found' });
        const user = info.result[0];
        const solved = new Set();
        if (status.status === 'OK') {
            for (const s of status.result) {
                if (s.verdict === 'OK' && s.problem) {
                    solved.add(`${s.problem.contestId}-${s.problem.index}`);
                }
            }
        }
        res.json({
            profile: {
                handle: user.handle,
                rating: user.rating,
                maxRating: user.maxRating,
                rank: user.rank,
                maxRank: user.maxRank
            },
            solvedCount: solved.size
        });
    }
    catch (e) {
        res.status(500).json({ error: 'integration_error' });
    }
});
exports.integrationsRouter.post('/save', async (req, res) => {
    const schema = zod_1.z.object({ userId: zod_1.z.string(), platform: zod_1.z.enum(['CODEFORCES']), username: zod_1.z.string(), statsJson: zod_1.z.any().optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const { userId, platform, username, statsJson } = parsed.data;
    const profile = await client_1.prisma.integrationProfile.upsert({ where: { userId_platform: { userId, platform } }, update: { username, statsJson }, create: { userId, platform, username, statsJson } });
    res.json({ profile });
});
