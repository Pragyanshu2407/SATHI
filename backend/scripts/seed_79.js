const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()

async function seed() {
  try {
    const dataPath = path.join(__dirname, '../79_data.json')
    const rawData = fs.readFileSync(dataPath, 'utf-8')
    const steps = JSON.parse(rawData)

    console.log(`Loaded ${steps.length} days/steps from JSON`)

    // Find a user to be the author
    const user = await prisma.user.findFirst()
    if (!user) {
        throw new Error('No users found in database. Please create a user first.')
    }
    console.log(`Using author: ${user.email} (${user.id})`)

    // 1. Create or Update the Sheet
    const sheet = await prisma.sheet.upsert({
      where: { id: 'strivers-79-sheet' },
      update: {
        title: "Striver's 79 Last Moment DSA Sheet",
        description: "79 DSA questions to ace your interviews.",
        isPublic: true,
        type: 'SYSTEM',
        authorId: user.id
      },
      create: {
        id: 'strivers-79-sheet',
        title: "Striver's 79 Last Moment DSA Sheet",
        description: "79 DSA questions to ace your interviews.",
        isPublic: true,
        type: 'SYSTEM',
        authorId: user.id
      }
    })

    console.log(`Sheet ID: ${sheet.id}`)

    // Clear existing problems for this sheet to avoid duplicates on re-run
    // (Since we removed the unique constraint, upsert is no longer safe/possible for this)
    await prisma.sheetProblem.deleteMany({
      where: { sheetId: sheet.id }
    })
    console.log('Cleared existing sheet problems.')

    let globalOrder = 1

    for (const [stepIndex, step] of steps.entries()) {
      console.log(`Processing Step ${stepIndex + 1}: ${step.title}`)

      // 2. Create Section (Day/Step)
      // Manual upsert logic for SheetSection as per SDE fix
      let section = await prisma.sheetSection.findFirst({
        where: {
          sheetId: sheet.id,
          title: step.title
        }
      })

      if (section) {
        section = await prisma.sheetSection.update({
          where: { id: section.id },
          data: { order: stepIndex + 1 }
        })
      } else {
        section = await prisma.sheetSection.create({
          data: {
            sheetId: sheet.id,
            title: step.title,
            order: stepIndex + 1
          }
        })
      }

      // 3. Process Problems
      for (const [probIndex, prob] of step.problems.entries()) {
        // Extract external ID
        let externalId = prob.url
        if (prob.platform === 'LEETCODE') {
           // https://leetcode.com/problems/two-sum/
           const match = prob.url.match(/problems\/([^/]+)/)
           if (match) externalId = match[1]
        } else if (prob.platform === 'CODINGNINJAS') {
           // https://www.naukri.com/code360/problems/count-inversions_615
           const match = prob.url.match(/problems\/([^/?]+)/)
           if (match) externalId = match[1]
        }

        // Create/Upsert Problem
        const problem = await prisma.problem.upsert({
          where: {
            platform_externalId: {
              platform: prob.platform === 'CODINGNINJAS' ? 'CODE360' : prob.platform,
              externalId: externalId
            }
          },
          update: {
            title: prob.title,
            url: prob.url,
            difficulty: 'MEDIUM' // Default
          },
          create: {
            title: prob.title,
            url: prob.url,
            platform: prob.platform === 'CODINGNINJAS' ? 'CODE360' : prob.platform,
            externalId: externalId,
            difficulty: 'MEDIUM'
          }
        })

        // Link to Sheet and Section
        // Use create instead of upsert because we want to allow duplicates (same problem in different sections/orders)
        // and we already cleared the sheet problems.
        await prisma.sheetProblem.create({
          data: {
            sheetId: sheet.id,
            problemId: problem.id,
            sectionId: section.id,
            order: globalOrder++,
            category: null
          }
        })
      }
    }

    console.log('Seeding completed.')

  } catch (error) {
    console.error('Error seeding 79 sheet:', error)
  } finally {
    await prisma.$disconnect()
  }
}

seed()
