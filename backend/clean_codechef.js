const { prisma } = require('./src/db/client')

async function clean() {
  const deleted = await prisma.problem.deleteMany({
    where: { platform: 'CODECHEF' }
  })
  console.log('Deleted CodeChef problems:', deleted.count)
}

clean()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
