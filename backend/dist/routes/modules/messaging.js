"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.messagingRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../security/auth");
const client_1 = require("../../db/client");
const zod_1 = require("zod");
const io_1 = require("../../realtime/io");
exports.messagingRouter = (0, express_1.Router)();
exports.messagingRouter.get('/threads', auth_1.requireAuth, async (req, res) => {
    const threads = await client_1.prisma.messageThread.findMany({
        where: { participants: { some: { userId: req.userId } } },
        include: {
            participants: { include: { user: true } },
            messages: { orderBy: { createdAt: 'desc' }, take: 1 }
        },
        orderBy: { createdAt: 'desc' }
    });
    res.json({ threads });
});
exports.messagingRouter.post('/threads', auth_1.requireAuth, async (req, res) => {
    const schema = zod_1.z.object({ participants: zod_1.z.array(zod_1.z.string()).min(1), subject: zod_1.z.string().optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const { participants, subject } = parsed.data;
    const allParticipants = Array.from(new Set([...participants, req.userId]));
    const thread = await client_1.prisma.messageThread.create({ data: { subject, participants: { create: allParticipants.map(id => ({ userId: id })) } } });
    res.json({ thread });
});
exports.messagingRouter.post('/threads/:threadId/messages', auth_1.requireAuth, async (req, res) => {
    const schema = zod_1.z.object({ content: zod_1.z.string().min(1).max(2000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const { content } = parsed.data;
    const threadId = req.params.threadId;
    const thread = await client_1.prisma.messageThread.findUnique({ where: { id: threadId }, include: { participants: { include: { user: { include: { profile: true } } } } } });
    if (!thread)
        return res.status(404).json({ error: 'not_found' });
    const isParticipant = thread.participants.some(p => p.userId === req.userId);
    if (!isParticipant)
        return res.status(403).json({ error: 'forbidden' });
    const message = await client_1.prisma.message.create({ data: { threadId, senderId: req.userId, content } });
    for (const p of thread.participants) {
        if (p.userId === req.userId)
            continue;
        const pref = p.user.profile;
        if (pref?.realTimeChats) {
            (0, io_1.emitToUser)(p.userId, 'message', { threadId, message });
        }
    }
    res.json({ message });
});
