const { prisma } = require('./src/db/client')

async function count() {
  const count = await prisma.problem.count()
  console.log('Problem count:', count)
}

count()
