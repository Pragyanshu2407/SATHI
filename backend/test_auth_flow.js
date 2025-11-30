const { prisma } = require('./src/db/client')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { env } = require('./src/config/env')

async function testAuth() {
  console.log('Starting Auth Flow Test...')
  
  const email = 'debug_user@example.com'
  const username = 'debug_user'
  const password = 'password123'
  const displayName = 'Debug User'

  try {
    // 1. Cleanup
    await prisma.user.deleteMany({
      where: {
        OR: [{ email }, { username }]
      }
    })
    console.log('Cleaned up previous debug user')

    // 2. Register (Simulate logic)
    console.log('Registering...')
    const hash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({ 
      data: { 
        email, 
        passwordHash: hash, 
        username, 
        displayName, 
        profile: { create: {} } 
      } 
    })
    console.log('User registered:', user.id)

    // 3. Login (Simulate logic)
    console.log('Attempting Login...')
    const fetchedUser = await prisma.user.findUnique({ 
      where: { email } 
    })

    if (!fetchedUser || !fetchedUser.passwordHash) {
      console.error('Login Failed: User not found or no hash')
      return
    }

    const match = await bcrypt.compare(password, fetchedUser.passwordHash)
    if (match) {
      console.log('Login SUCCESS! Password matches.')
      const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '7d' })
      console.log('Generated Token:', token.substring(0, 20) + '...')
    } else {
      console.error('Login FAILED: Password did not match.')
    }

  } catch (e) {
    console.error('Test failed with error:', e)
  } finally {
    await prisma.$disconnect()
  }
}

testAuth()
