"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const passport_1 = __importDefault(require("passport"));
const passport_google_oauth20_1 = require("passport-google-oauth20");
const passport_github2_1 = require("passport-github2");
const env_1 = require("../config/env");
const client_1 = require("../db/client");
passport_1.default.use(new passport_google_oauth20_1.Strategy({
    clientID: env_1.env.googleClientId,
    clientSecret: env_1.env.googleClientSecret,
    callbackURL: '/api/auth/oauth/google/callback'
}, async (_accessToken, _refreshToken, profile, done) => {
    const email = profile.emails?.[0]?.value;
    const username = profile.username || profile.id;
    const displayName = profile.displayName || username;
    if (!email)
        return done(null, false);
    let user = await client_1.prisma.user.findUnique({ where: { email } });
    if (!user) {
        user = await client_1.prisma.user.create({ data: { email, username, displayName, profile: { create: {} } } });
    }
    done(null, user);
}));
passport_1.default.use(new passport_github2_1.Strategy({
    clientID: env_1.env.githubClientId,
    clientSecret: env_1.env.githubClientSecret,
    callbackURL: '/api/auth/oauth/github/callback'
}, async (_accessToken, _refreshToken, profile, done) => {
    const email = profile.emails?.[0]?.value || `${profile.id}@users.noreply.github.com`;
    const username = profile.username || profile.id;
    const displayName = profile.displayName || username;
    let user = await client_1.prisma.user.findUnique({ where: { email } });
    if (!user) {
        user = await client_1.prisma.user.create({ data: { email, username, displayName, profile: { create: {} } } });
    }
    done(null, user);
}));
