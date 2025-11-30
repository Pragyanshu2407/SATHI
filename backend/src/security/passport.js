const passport = require('passport')
const { Strategy: GoogleStrategy } = require('passport-google-oauth20')
const { Strategy: GithubStrategy } = require('passport-github2')
const { env } = require('../config/env')
const { prisma } = require('../db/client')

const oauthEnabled = {
  google: Boolean(env.googleClientId && env.googleClientSecret),
  github: Boolean(env.githubClientId && env.githubClientSecret)
}

if (oauthEnabled.google) {
  passport.use(new GoogleStrategy({
    clientID: env.googleClientId,
    clientSecret: env.googleClientSecret,
    callbackURL: 'http://localhost:4000/auth/google/callback'
  }, async (_accessToken, _refreshToken, profile, done) => {
    try {
      const emailRaw = (profile.emails && profile.emails[0] && profile.emails[0].value) || (profile._json && profile._json.email) || null
      const email = emailRaw || `${profile.id}@google.local`
      let user = await prisma.user.findUnique({ where: { email } })
      if (!user) {
        const base = (profile.displayName || (email.split('@')[0]) || `user_${profile.id}`).toLowerCase().replace(/[^a-z0-9_]+/g, '') || `user_${profile.id}`
        let candidate = base.slice(0, 32)
        let tries = 0
        while (tries < 5) {
          const exists = await prisma.user.findUnique({ where: { username: candidate } })
          if (!exists) break
          candidate = `${base}_${Math.floor(Math.random()*10000)}`.slice(0, 32)
          tries += 1
        }
        user = await prisma.user.create({ data: { email, username: candidate, displayName: profile.displayName || candidate, profile: { create: {} } } })
        user.oauthNew = true
      }
      done(null, user)
    } catch (e) {
      done(e)
    }
  }))
}

if (oauthEnabled.github) {
  passport.use(new GithubStrategy({
    clientID: env.githubClientId,
    clientSecret: env.githubClientSecret,
    callbackURL: '/auth/github/callback'
  }, async (_accessToken, _refreshToken, profile, done) => {
    try {
      const email = (profile.emails && profile.emails[0] && profile.emails[0].value) || `${profile.id}@users.noreply.github.com`
      const username = profile.username || profile.id
      const displayName = profile.displayName || username
      let user = await prisma.user.findUnique({ where: { email } })
      if (!user) {
        user = await prisma.user.create({ data: { email, username, displayName, profile: { create: {} } } })
        user.oauthNew = true
      }
      done(null, user)
    } catch (e) {
      done(e)
    }
  }))
}

module.exports = { oauthEnabled }
