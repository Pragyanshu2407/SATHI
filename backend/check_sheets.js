const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function check() {
  const sheets = await prisma.sheet.findMany({
    include: { _count: { select: { problems: true } } }
  })
  console.log('Sheets found:', sheets)
}

check()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect())
