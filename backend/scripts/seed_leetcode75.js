const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()

async function seed() {
  try {
    const dataPath = path.join(__dirname, '../leetcode75_data.json')
    const rawData = fs.readFileSync(dataPath, 'utf-8')
    const sections = JSON.parse(rawData)

    console.log(`Loaded ${sections.length} sections from JSON`)

    // Find a user to be the author
    const user = await prisma.user.findFirst()
    if (!user) {
        throw new Error('No users found in database. Please create a user first.')
    }
    console.log(`Using author: ${user.email} (${user.id})`)

    // 1. Create or Update the Sheet
    const sheet = await prisma.sheet.upsert({
      where: { id: 'leetcode-75-sheet' },
      update: {
        title: "LeetCode 75 Sheet",
        description: "Ace Coding Interview with 75 Qs",
        isPublic: true,
        type: 'SYSTEM',
        authorId: user.id
      },
      create: {
        id: 'leetcode-75-sheet',
        title: "LeetCode 75 Sheet",
        description: "Ace Coding Interview with 75 Qs",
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

    for (const [sectionIndex, sectionData] of sections.entries()) {
      console.log(`Processing Section ${sectionIndex + 1}: ${sectionData.title}`)

      // 2. Create Section
      let section = await prisma.sheetSection.findFirst({
        where: {
          sheetId: sheet.id,
          title: sectionData.title
        }
      })

      if (section) {
        section = await prisma.sheetSection.update({
          where: { id: section.id },
          data: { order: sectionIndex + 1 }
        })
      } else {
        section = await prisma.sheetSection.create({
          data: {
            sheetId: sheet.id,
            title: sectionData.title,
            order: sectionIndex + 1
          }
        })
      }

      // 3. Process Problems
      for (const [probIndex, prob] of sectionData.problems.entries()) {
        // Extract external ID
        let externalId = prob.url
        if (prob.platform === 'LEETCODE') {
           const match = prob.url.match(/problems\/([^/]+)/)
           if (match) externalId = match[1]
        }

        // Create/Upsert Problem
        const problem = await prisma.problem.upsert({
          where: {
            platform_externalId: {
              platform: 'LEETCODE',
              externalId: externalId
            }
          },
          update: {
            title: prob.title,
            url: prob.url,
            difficulty: prob.difficulty.toUpperCase()
          },
          create: {
            title: prob.title,
            url: prob.url,
            platform: 'LEETCODE',
            externalId: externalId,
            difficulty: prob.difficulty.toUpperCase()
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
    console.error('Error seeding LeetCode 75 sheet:', error)
  } finally {
    await prisma.$disconnect()
  }
}

seed()
