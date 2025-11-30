const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient({ log: ['error'], errorFormat: 'minimal' })

prisma.$connect()
  .then(() => {
    console.log('Database connected')
  })
  .catch((e) => {
    console.error('Database connection failed', e)
  })

module.exports = { prisma }
