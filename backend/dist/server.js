"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const app_1 = require("./app");
const env_1 = require("./config/env");
const io_1 = require("./realtime/io");
const app = (0, app_1.createApp)();
const server = http_1.default.createServer(app);
const io = new socket_io_1.Server(server, {
    cors: { origin: env_1.env.corsOrigin, credentials: true }
});
io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token)
        return next(new Error('unauthorized'));
    try {
        const payload = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
        socket.userId = payload.sub;
        next();
    }
    catch {
        next(new Error('unauthorized'));
    }
});
io.on('connection', socket => {
    const userId = socket.userId;
    (0, io_1.joinUserRoom)(socket, userId);
    socket.on('disconnect', () => { });
});
(0, io_1.setIO)(io);
server.listen(env_1.env.port, () => { });
