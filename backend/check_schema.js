const { prisma } = require('./src/db/client');

async function check() {
  try {
    if (prisma.dailyChallenge) {
      console.log('DailyChallenge model exists on Prisma Client.');
      const count = await prisma.dailyChallenge.count();
      console.log('Count:', count);
    } else {
      console.log('DailyChallenge model DOES NOT exist on Prisma Client.');
    }
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await prisma.$disconnect();
  }
}

check();
