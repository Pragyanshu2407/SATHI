"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.socialRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../security/auth");
const client_1 = require("../../db/client");
const zod_1 = require("zod");
exports.socialRouter = (0, express_1.Router)();
exports.socialRouter.post('/follow/:userId', auth_1.requireAuth, async (req, res) => {
    const targetId = req.params.userId;
    if (targetId === req.userId)
        return res.status(400).json({ error: 'invalid_target' });
    await client_1.prisma.follow.create({ data: { followerId: req.userId, followingId: targetId } }).catch(() => { });
    res.json({ ok: true });
});
exports.socialRouter.post('/unfollow/:userId', auth_1.requireAuth, async (req, res) => {
    const targetId = req.params.userId;
    await client_1.prisma.follow.delete({ where: { followerId_followingId: { followerId: req.userId, followingId: targetId } } }).catch(() => { });
    res.json({ ok: true });
});
exports.socialRouter.get('/feed', auth_1.requireAuth, async (req, res) => {
    const following = await client_1.prisma.follow.findMany({ where: { followerId: req.userId } });
    const ids = [req.userId, ...following.map(f => f.followingId)];
    const posts = await client_1.prisma.post.findMany({ where: { authorId: { in: ids } }, orderBy: { createdAt: 'desc' }, take: 50, include: { author: true } });
    res.json({ posts });
});
exports.socialRouter.post('/posts', auth_1.requireAuth, async (req, res) => {
    const schema = zod_1.z.object({ content: zod_1.z.string().min(1).max(1000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const post = await client_1.prisma.post.create({ data: { authorId: req.userId, content: parsed.data.content } });
    res.json({ post });
});
