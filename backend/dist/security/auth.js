"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const requireAuth = (req, res, next) => {
    const h = req.headers.authorization;
    if (!h)
        return res.status(401).json({ error: 'unauthorized' });
    const token = h.replace('Bearer ', '');
    try {
        const payload = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
        req.userId = payload.sub;
        next();
    }
    catch {
        res.status(401).json({ error: 'unauthorized' });
    }
};
exports.requireAuth = requireAuth;
