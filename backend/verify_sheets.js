const { prisma } = require('./src/db/client')

async function verify() {
  const sheets = await prisma.sheet.findMany({
    include: { _count: { select: { problems: true } } }
  })
  console.log('Sheets found:', sheets.length)
  sheets.forEach(s => {
    console.log(`- ${s.title} (${s.type}): ${s._count.problems} problems`)
  })
}

verify()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
