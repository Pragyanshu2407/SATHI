"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storageRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../security/auth");
const zod_1 = require("zod");
const s3_1 = require("../../storage/s3");
exports.storageRouter = (0, express_1.Router)();
exports.storageRouter.get('/presign', auth_1.requireAuth, async (req, res) => {
    const schema = zod_1.z.object({ contentType: zod_1.z.string() });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success)
        return res.status(400).json({ error: 'invalid_input' });
    const { contentType } = parsed.data;
    const result = await (0, s3_1.presignUpload)(contentType);
    res.json(result);
});
