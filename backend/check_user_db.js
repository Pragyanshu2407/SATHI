const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkUser() {
  const username = 'snehilsr91';
  console.log(`Checking database for user: ${username}`);
  
  try {
    const user = await prisma.user.findFirst({
      where: { username },
      include: { profile: true }
    });
    
    if (user) {
      console.log('User found:', user.username);
      console.log('Profile:', JSON.stringify(user.profile, null, 2));
    } else {
      console.log('User not found');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUser();
