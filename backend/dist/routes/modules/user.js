"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../security/auth");
const client_1 = require("../../db/client");
const zod_1 = require("zod");
exports.userRouter = (0, express_1.Router)();
exports.userRouter.get('/me', auth_1.requireAuth, async (req, res) => {
    const user = await client_1.prisma.user.findUnique({ where: { id: req.userId }, include: { profile: true } });
    if (!user)
        return res.status(404).json({ error: 'not_found' });
    res.json({ user });
});
exports.userRouter.put('/me', auth_1.requireAuth, async (req, res) => {
    const schema = zod_1.z.object({
        displayName: zod_1.z.string().min(1).optional(),
        bio: zod_1.z.string().max(1000).optional(),
        avatarUrl: zod_1.z.string().url().optional(),
        handles: zod_1.z.object({
            codeforces: zod_1.z.string().optional(),
            codechef: zod_1.z.string().optional(),
            leetcode: zod_1.z.string().optional(),
            atcoder: zod_1.z.string().optional(),
            hackerrank: zod_1.z.string().optional(),
            hackerearth: zod_1.z.string().optional(),
            gfg: zod_1.z.string().optional(),
            code360: zod_1.z.string().optional(),
            interviewbit: zod_1.z.string().optional()
        }).optional(),
        settings: zod_1.z.object({
            realTimeChats: zod_1.z.boolean().optional(),
            threadMessages: zod_1.z.boolean().optional()
        }).optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const data = parsed.data;
    if (data.displayName || data.avatarUrl) {
        await client_1.prisma.user.update({ where: { id: req.userId }, data: { displayName: data.displayName, avatarUrl: data.avatarUrl } });
    }
    const profileUpdate = {};
    if (data.bio)
        profileUpdate.bio = data.bio;
    if (data.handles) {
        Object.assign(profileUpdate, data.handles);
    }
    if (data.settings) {
        if (typeof data.settings.realTimeChats === 'boolean')
            profileUpdate.realTimeChats = data.settings.realTimeChats;
        if (typeof data.settings.threadMessages === 'boolean')
            profileUpdate.threadMessages = data.settings.threadMessages;
    }
    if (Object.keys(profileUpdate).length > 0) {
        await client_1.prisma.profile.update({ where: { userId: req.userId }, data: profileUpdate });
    }
    const user = await client_1.prisma.user.findUnique({ where: { id: req.userId }, include: { profile: true } });
    res.json({ user });
});
exports.userRouter.post('/me/toggle', auth_1.requireAuth, async (req, res) => {
    const schema = zod_1.z.object({ key: zod_1.z.enum(['realTimeChats', 'threadMessages']), value: zod_1.z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const { key, value } = parsed.data;
    const profile = await client_1.prisma.profile.update({ where: { userId: req.userId }, data: { [key]: value } });
    res.json({ profile });
});
