const { prisma } = require('../src/db/client')
const { normalizeTopics } = require('../src/utils/topicNormalizer')

async function main() {
  console.log('Starting topic normalization...')
  
  const batchSize = 1000
  let skip = 0
  let totalUpdated = 0

  while (true) {
    const problems = await prisma.problem.findMany({
      take: batchSize,
      skip: skip,
      select: { id: true, topics: true }
    })

    if (problems.length === 0) break

    console.log(`Processing batch ${skip} - ${skip + problems.length}...`)

    const updates = []
    for (const p of problems) {
      const normalized = normalizeTopics(p.topics)
      // Check if topics actually changed (simple length check + set comparison)
      const originalSet = new Set(p.topics)
      const newSet = new Set(normalized)
      
      let changed = originalSet.size !== newSet.size
      if (!changed) {
        for (const t of normalized) {
          if (!originalSet.has(t)) {
            changed = true
            break
          }
        }
      }

      if (changed) {
        updates.push(
          prisma.problem.update({
            where: { id: p.id },
            data: { topics: normalized }
          })
        )
      }
    }

    if (updates.length > 0) {
      await prisma.$transaction(updates)
      totalUpdated += updates.length
      console.log(`Updated ${updates.length} problems in this batch.`)
    }

    skip += batchSize
  }

  console.log(`Normalization complete. Total problems updated: ${totalUpdated}`)
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect()
  })
