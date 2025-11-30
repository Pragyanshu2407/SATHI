require('dotenv/config')

const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'change-me',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:8080,http://localhost:5173,http://localhost:3000').split(','),
  awsRegion: process.env.AWS_REGION || '',
  awsBucket: process.env.AWS_BUCKET || '',
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_SECRET || '',
  githubClientId: process.env.GITHUB_CLIENT_ID || '',
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET || ''
}

module.exports = { env }
