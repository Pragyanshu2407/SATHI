const { prisma } = require('../src/db/client')

async function seed() {
  console.log('Seeding sheets...')

  // 1. Blind 75
  const blind75 = await prisma.sheet.upsert({
    where: { id: 'system-blind-75' }, // UUIDs usually, but for seed we check title? No, upsert needs unique.
    // We can't use upsert easily without a unique field other than ID.
    // So we check if it exists first.
    create: {
      title: 'Blind 75',
      description: 'The most famous list of 75 LeetCode problems to ace interviews.',
      type: 'SYSTEM',
      isPublic: true
    },
    update: {}
  })
  
  // Find some problems to add (Two Sum, etc.)
  // We'll search for them.
  const blindProblems = await prisma.problem.findMany({
    where: {
      OR: [
        { title: { contains: 'Two Sum', mode: 'insensitive' } },
        { title: { contains: 'Best Time to Buy and Sell Stock', mode: 'insensitive' } },
        { title: { contains: 'Contains Duplicate', mode: 'insensitive' } },
        { title: { contains: 'Product of Array Except Self', mode: 'insensitive' } },
        { title: { contains: 'Maximum Subarray', mode: 'insensitive' } }
      ]
    },
    take: 10
  })

  // Add to sheet
  for (let i = 0; i < blindProblems.length; i++) {
    await prisma.sheetProblem.upsert({
      where: {
        sheetId_problemId: {
          sheetId: blind75.id,
          problemId: blindProblems[i].id
        }
      },
      create: {
        sheetId: blind75.id,
        problemId: blindProblems[i].id,
        order: i + 1
      },
      update: {}
    })
  }
  console.log(`Added ${blindProblems.length} problems to Blind 75`)

  // 2. Striver's A2Z DSA Course
  const striverTitle = "Striver's A2Z DSA Course/Sheet"
  const existingStriver = await prisma.sheet.findFirst({ where: { title: striverTitle } })
  if (existingStriver) {
    await prisma.sheet.delete({ where: { id: existingStriver.id } })
  }

  const striver = await prisma.sheet.create({
    data: {
      title: striverTitle,
      description: "Step-by-step guide to master Data Structures & Algorithms. Crack any FAANG or PBCs.",
      type: 'SYSTEM',
      isPublic: true,
      sections: {
        create: [
          { title: "Step 1: Learn the basics", order: 1 },
          { title: "Step 2: Learn Important Sorting Techniques", order: 2 },
          { title: "Step 3: Solve Problems on Arrays", order: 3 },
          { title: "Step 4: Binary Search", order: 4 },
          { title: "Step 5: Strings", order: 5 },
          { title: "Step 6: Learn LinkedList", order: 6 }
        ]
      }
    },
    include: { sections: true }
  })
  
  const sections = striver.sections
  const step1 = sections.find(s => s.title.includes("Step 1"))
  
  // Helper to create problem if not exists and add to sheet
  const addProblem = async (title, url, difficulty, sectionId, category, order) => {
    let problem = await prisma.problem.findFirst({ where: { title } })
    if (!problem) {
      problem = await prisma.problem.create({
        data: {
          title,
          url,
          difficulty,
          platform: 'OTHER',
          externalId: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          topics: []
        }
      })
    }
    await prisma.sheetProblem.create({
      data: {
        sheetId: striver.id,
        sectionId,
        problemId: problem.id,
        order,
        category
      }
    })
  }

  // Step 1 Content
  // Lec 1: Things to Know
  await addProblem("User Input / Output", "https://takeuforward.org/c/c-basics/user-input-output/", "EASY", step1.id, "Lec 1: Things to Know", 1)
  await addProblem("Data Types", "https://takeuforward.org/c/c-basics/data-types/", "EASY", step1.id, "Lec 1: Things to Know", 2)
  await addProblem("If Else statements", "https://takeuforward.org/c/c-basics/if-else-statements/", "EASY", step1.id, "Lec 1: Things to Know", 3)
  await addProblem("Switch Statement", "https://takeuforward.org/c/c-basics/switch-statement/", "EASY", step1.id, "Lec 1: Things to Know", 4)
  
  // Lec 2: Build Logic
  await addProblem("Patterns", "https://takeuforward.org/strivers-a2z-dsa-course/must-do-pattern-problems-before-starting-dsa/", "MEDIUM", step1.id, "Lec 2: Build Logic", 5)

  // Lec 3: Learn STL
  await addProblem("C++ STL", "https://takeuforward.org/c/c-stl-tutorial-most-frequent-used-stl-containers/", "MEDIUM", step1.id, "Lec 3: Learn STL", 6)

  // Lec 4: Basic Maths
  await addProblem("Count Digits", "https://takeuforward.org/data-structure/count-digits-in-a-number/", "EASY", step1.id, "Lec 4: Basic Maths", 7)
  await addProblem("Reverse a Number", "https://takeuforward.org/c-programs/reverse-a-number-in-c/", "EASY", step1.id, "Lec 4: Basic Maths", 8)
  await addProblem("Check Palindrome", "https://takeuforward.org/data-structure/check-if-a-number-is-palindrome-or-not/", "EASY", step1.id, "Lec 4: Basic Maths", 9)
  await addProblem("GCD or HCF", "https://takeuforward.org/data-structure/find-gcd-of-two-numbers/", "EASY", step1.id, "Lec 4: Basic Maths", 10)
  await addProblem("Armstrong Numbers", "https://takeuforward.org/maths/check-if-a-number-is-armstrong-number-or-not/", "EASY", step1.id, "Lec 4: Basic Maths", 11)
  await addProblem("Print all Divisors", "https://takeuforward.org/data-structure/print-all-divisors-of-a-given-number/", "EASY", step1.id, "Lec 4: Basic Maths", 12)
  await addProblem("Check Prime", "https://takeuforward.org/data-structure/check-if-a-number-is-prime-or-not/", "EASY", step1.id, "Lec 4: Basic Maths", 13)

  // Lec 5: Basic Recursion
  await addProblem("Print 1 to N without loop", "https://takeuforward.org/recursion/print-1-to-n-using-recursion/", "EASY", step1.id, "Lec 5: Basic Recursion", 14)
  await addProblem("Print N to 1 without loop", "https://takeuforward.org/recursion/print-n-to-1-using-recursion/", "EASY", step1.id, "Lec 5: Basic Recursion", 15)
  await addProblem("Sum of first N numbers", "https://takeuforward.org/data-structure/sum-of-first-n-natural-numbers/", "EASY", step1.id, "Lec 5: Basic Recursion", 16)
  await addProblem("Factorial of N numbers", "https://takeuforward.org/data-structure/factorial-of-a-number-iterative-and-recursive/", "EASY", step1.id, "Lec 5: Basic Recursion", 17)
  await addProblem("Reverse an Array", "https://takeuforward.org/data-structure/reverse-a-given-array/", "EASY", step1.id, "Lec 5: Basic Recursion", 18)
  await addProblem("Check if string is palindrome", "https://takeuforward.org/data-structure/check-if-the-given-string-is-palindrome-or-not/", "EASY", step1.id, "Lec 5: Basic Recursion", 19)
  await addProblem("Fibonacci Number", "https://takeuforward.org/dynamic-programming/introduction-to-dynamic-programming-fibonacci-series/", "EASY", step1.id, "Lec 5: Basic Recursion", 20)

  // Lec 6: Basic Hashing
  await addProblem("Count frequencies of array elements", "https://takeuforward.org/data-structure/count-frequency-of-each-element-in-the-array/", "EASY", step1.id, "Lec 6: Basic Hashing", 21)
  await addProblem("Highest / Lowest Frequency Element", "https://takeuforward.org/arrays/find-the-highest-lowest-frequency-element/", "EASY", step1.id, "Lec 6: Basic Hashing", 22)

  console.log(`Re-seeded Striver's A2Z with real content (Step 1)`)
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
