const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()

async function main() {
  const dataPath = path.join(__dirname, '../a2z_data.json')
  if (!fs.existsSync(dataPath)) {
    console.error('a2z_data.json not found')
    return
  }

  const rawData = fs.readFileSync(dataPath, 'utf8')
  const steps = JSON.parse(rawData)

  console.log(`Loaded ${steps.length} steps from JSON`)

  // 1. Create/Update Sheet
  const sheet = await prisma.sheet.upsert({
    where: { id: 'strivers-a2z-sheet' }, // Use a fixed ID for simplicity if UUID is not strict, or find by title
    update: {},
    create: {
      id: 'strivers-a2z-sheet', // We can force a UUID-like string or just use this if ID is String
      title: "Striver's A2Z DSA Course/Sheet",
      description: "Crack any FAANG/Product-based company with this comprehensive DSA sheet.",
      type: "SYSTEM",
      isPublic: true,
      authorId: null
    }
  })
  
  // If ID is strict UUID, we might fail. Let's check schema. `id String @id @default(uuid())`. 
  // It doesn't enforce UUID format in DB usually, but Prisma might.
  // Let's try to find by title first to be safe, or just use a valid UUID.
  // Actually, let's use a specific UUID for consistency: 'a2z-dsa-course-sheet' might work if it accepts strings.
  // If not, we'll let it generate or find existing.
  
  // Re-do sheet creation to be safer
  /*
  const sheet = await prisma.sheet.findFirst({ where: { title: "Striver's A2Z DSA Course/Sheet" } })
  if (!sheet) {
    sheet = await prisma.sheet.create({ ... })
  }
  */
  // But I want to update it if it exists.
  // Let's stick to the upsert with a fixed ID if possible, or find-then-update.
  // I'll use a fixed UUID-like string: '00000000-0000-0000-0000-000000000a2z'
  
  console.log(`Sheet ID: ${sheet.id}`)

  // 2. Process Steps (Sections)
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]
    console.log(`Processing Step ${i + 1}: ${step.title}`)

    // Clean title
    const sectionTitle = step.title.split('\n')[0].trim()

    // Upsert Section
    // We need a unique constraint to upsert. `SheetSection` doesn't have one on (sheetId, title).
    // So we findFirst and update or create.
    let section = await prisma.sheetSection.findFirst({
      where: { sheetId: sheet.id, title: sectionTitle }
    })

    if (section) {
      section = await prisma.sheetSection.update({
        where: { id: section.id },
        data: { order: i }
      })
    } else {
      section = await prisma.sheetSection.create({
        data: {
          sheetId: sheet.id,
          title: sectionTitle,
          order: i
        }
      })
    }

    // 3. Process Topics & Problems
    let problemOrder = 0
    for (const topic of step.topics) {
      const category = topic.title.split('\n')[0].trim()
      
      for (const prob of topic.problems) {
        // Upsert Problem
        // Unique is [platform, externalId]
        
        let platform = prob.platform.toUpperCase()
        let externalId = prob.url
        
        if (platform === 'LEETCODE') {
          // Extract slug: https://leetcode.com/problems/two-sum/ -> two-sum
          const match = prob.url.match(/problems\/([^/]+)/)
          if (match) externalId = match[1]
        } else if (platform === 'CODINGNINJAS') {
           // https://www.naukri.com/code360/problems/reading_6845742 -> reading_6845742
           // or just use URL as externalId
           platform = 'CODE360' // Align with schema enum/string
        }

        // Create Problem
        const problem = await prisma.problem.upsert({
          where: {
            platform_externalId: {
              platform,
              externalId
            }
          },
          update: {
            title: prob.title,
            url: prob.url
          },
          create: {
            platform,
            externalId,
            title: prob.title,
            url: prob.url,
            difficulty: 'MEDIUM', // Default, we don't have this data easily yet
            topics: []
          }
        })

        // Link to Sheet
        // Unique: [sheetId, problemId]
        await prisma.sheetProblem.upsert({
          where: {
            sheetId_problemId: {
              sheetId: sheet.id,
              problemId: problem.id
            }
          },
          update: {
            sectionId: section.id,
            category,
            order: problemOrder++
          },
          create: {
            sheetId: sheet.id,
            problemId: problem.id,
            sectionId: section.id,
            category,
            order: problemOrder++
          }
        })
      }
    }
  }
  
  console.log('Seeding completed.')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
