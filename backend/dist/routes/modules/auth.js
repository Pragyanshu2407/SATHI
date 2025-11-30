"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const bcrypt = __importStar(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("../../db/client");
const env_1 = require("../../config/env");
const auth_1 = require("../../security/auth");
const passport_1 = __importDefault(require("passport"));
exports.authRouter = (0, express_1.Router)();
exports.authRouter.post('/register', async (req, res) => {
    const schema = zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(8),
        username: zod_1.z.string().min(3),
        displayName: zod_1.z.string().min(1)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const { email, password, username, displayName } = parsed.data;
    const existing = await client_1.prisma.user.findFirst({ where: { OR: [{ email }, { username }] } });
    if (existing)
        return res.status(409).json({ error: 'user_exists' });
    const hash = await bcrypt.hash(password, 10);
    const user = await client_1.prisma.user.create({ data: { email, passwordHash: hash, username, displayName, profile: { create: {} } } });
    const token = jsonwebtoken_1.default.sign({ sub: user.id }, env_1.env.jwtSecret, { expiresIn: '7d' });
    res.json({ token, user });
});
exports.authRouter.post('/login', async (req, res) => {
    const schema = zod_1.z.object({ email: zod_1.z.string().email(), password: zod_1.z.string().min(8) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const { email, password } = parsed.data;
    const user = await client_1.prisma.user.findUnique({ where: { email }, include: { profile: true } });
    if (!user || !user.passwordHash)
        return res.status(401).json({ error: 'invalid_credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok)
        return res.status(401).json({ error: 'invalid_credentials' });
    const token = jsonwebtoken_1.default.sign({ sub: user.id }, env_1.env.jwtSecret, { expiresIn: '7d' });
    res.json({ token, user });
});
exports.authRouter.get('/me', auth_1.requireAuth, async (req, res) => {
    const user = await client_1.prisma.user.findUnique({ where: { id: req.userId }, include: { profile: true } });
    if (!user)
        return res.status(404).json({ error: 'not_found' });
    res.json({ user });
});
exports.authRouter.post('/logout', (req, res) => {
    res.json({ ok: true });
});
exports.authRouter.get('/oauth/google', passport_1.default.authenticate('google', { scope: ['profile', 'email'], session: false }));
exports.authRouter.get('/oauth/google/callback', passport_1.default.authenticate('google', { session: false }), async (req, res) => {
    const user = req.user;
    const token = jsonwebtoken_1.default.sign({ sub: user.id }, env_1.env.jwtSecret, { expiresIn: '7d' });
    const redirectUrl = new URL(req.headers.referer || 'http://localhost:8080');
    redirectUrl.searchParams.set('token', token);
    res.redirect(redirectUrl.toString());
});
exports.authRouter.get('/oauth/github', passport_1.default.authenticate('github', { scope: ['user:email'], session: false }));
exports.authRouter.get('/oauth/github/callback', passport_1.default.authenticate('github', { session: false }), async (req, res) => {
    const user = req.user;
    const token = jsonwebtoken_1.default.sign({ sub: user.id }, env_1.env.jwtSecret, { expiresIn: '7d' });
    const redirectUrl = new URL(req.headers.referer || 'http://localhost:8080');
    redirectUrl.searchParams.set('token', token);
    res.redirect(redirectUrl.toString());
});
