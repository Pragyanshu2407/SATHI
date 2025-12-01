const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()

async function seed() {
  try {
    const dataPath = path.join(__dirname, '../blind75_data.json')
    const rawData = fs.readFileSync(dataPath, 'utf-8')
    const steps = JSON.parse(rawData)

    console.log(`Loaded ${steps.length} days from JSON`)

    // Find a user to be the author
    const user = await prisma.user.findFirst()
    if (!user) {
        throw new Error('No users found in database. Please create a user first.')
    }
    console.log(`Using author: ${user.email} (${user.id})`)

    // 1. Create or Update the Sheet
    const sheet = await prisma.sheet.upsert({
      where: { id: 'blind-75-sheet' },
      update: {
        title: "Blind 75 Sheet",
        description: "The famous Blind 75 LeetCode questions.",
        isPublic: true,
        type: 'SYSTEM',
        authorId: user.id
      },
      create: {
        id: 'blind-75-sheet',
        title: "Blind 75 Sheet",
        description: "The famous Blind 75 LeetCode questions.",
        isPublic: true,
        type: 'SYSTEM',
        authorId: user.id
      }
    })

    console.log(`Sheet ID: ${sheet.id}`)

    // Clear existing problems for this sheet
    await prisma.sheetProblem.deleteMany({
      where: { sheetId: sheet.id }
    })
    console.log('Cleared existing sheet problems.')

    let globalOrder = 1

    for (const [stepIndex, step] of steps.entries()) {
      console.log(`Processing Day ${stepIndex + 1}: ${step.title}`)

      // 2. Create Section (Day)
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
           const match = prob.url.match(/problems\/([^/]+)/)
           if (match) externalId = match[1]
        } else if (prob.platform === 'CODINGNINJAS') {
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
            difficulty: 'MEDIUM' 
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
    console.error('Error seeding Blind 75 sheet:', error)
  } finally {
    await prisma.$disconnect()
  }
}

seed()
