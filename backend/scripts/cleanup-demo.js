require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') })
const { PrismaClient } = require('@prisma/client')

;(async () => {
  const prisma = new PrismaClient()
  try {
    const user = await prisma.user.findUnique({ where: { email: 'demo@example.com' } })
    if (!user) {
      console.log('No demo user found')
      await prisma.$disconnect()
      process.exit(0)
    }
    const uid = user.id
    await prisma.follow.deleteMany({ where: { OR: [{ followerId: uid }, { followingId: uid }] } })
    await prisma.post.deleteMany({ where: { authorId: uid } })
    await prisma.message.deleteMany({ where: { senderId: uid } })
    await prisma.threadParticipant.deleteMany({ where: { userId: uid } })
    await prisma.integrationProfile.deleteMany({ where: { userId: uid } })
    await prisma.problemSolve.deleteMany({ where: { userId: uid } })
    await prisma.contestParticipation.deleteMany({ where: { userId: uid } })
    await prisma.userSkill.deleteMany({ where: { userId: uid } })
    await prisma.profile.deleteMany({ where: { userId: uid } })
    await prisma.user.delete({ where: { id: uid } })
    console.log('Deleted demo user and related data')
  } catch (e) {
    console.error(e)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
})()

