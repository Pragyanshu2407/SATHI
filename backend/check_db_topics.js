const { prisma } = require('./src/db/client')

async function check() {
  const gfgTotal = await prisma.problem.count({ where: { platform: 'GFG' } })
  const gfgWithTopics = await prisma.problem.count({ 
    where: { 
      platform: 'GFG',
      topics: { isEmpty: false }
    } 
  })
  console.log(`GFG: ${gfgWithTopics}/${gfgTotal} have topics`)

  const ccTotal = await prisma.problem.count({ where: { platform: 'CODECHEF' } })
  const ccWithTopics = await prisma.problem.count({ 
    where: { 
      platform: 'CODECHEF',
      topics: { isEmpty: false }
    } 
  })
  console.log(`CodeChef: ${ccWithTopics}/${ccTotal} have topics`)
  
  // Sample one with topics if any
  if (gfgWithTopics > 0) {
    const p = await prisma.problem.findFirst({ where: { platform: 'GFG', topics: { isEmpty: false } } })
    console.log('Sample GFG with topics:', p.topics)
  }

  const ccSample = await prisma.problem.findFirst({ where: { platform: 'CODECHEF' } })
  console.log('Sample CodeChef:', ccSample.topics)
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
