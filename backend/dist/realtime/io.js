"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitToUser = exports.joinUserRoom = exports.getIO = exports.setIO = void 0;
let ioInstance = null;
const setIO = (io) => {
    ioInstance = io;
};
exports.setIO = setIO;
const getIO = () => ioInstance;
exports.getIO = getIO;
const joinUserRoom = (socket, userId) => {
    socket.join(`user:${userId}`);
};
exports.joinUserRoom = joinUserRoom;
const emitToUser = (userId, event, payload) => {
    ioInstance?.to(`user:${userId}`).emit(event, payload);
};
exports.emitToUser = emitToUser;
