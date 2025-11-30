"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.presignUpload = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const env_1 = require("../config/env");
const crypto_1 = require("crypto");
const client = new client_s3_1.S3Client({ region: env_1.env.awsRegion, credentials: env_1.env.awsAccessKeyId && env_1.env.awsSecretAccessKey ? { accessKeyId: env_1.env.awsAccessKeyId, secretAccessKey: env_1.env.awsSecretAccessKey } : undefined });
const presignUpload = async (contentType) => {
    const key = `uploads/${(0, crypto_1.randomUUID)()}`;
    const command = new client_s3_1.PutObjectCommand({ Bucket: env_1.env.awsBucket, Key: key, ContentType: contentType });
    const url = await (0, s3_request_presigner_1.getSignedUrl)(client, command, { expiresIn: 60 * 5 });
    return { url, key };
};
exports.presignUpload = presignUpload;
