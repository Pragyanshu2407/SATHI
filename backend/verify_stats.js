const { fetchStatsForUser } = require('./src/jobs/fetchStats');
const { prisma } = require('./src/db/client');

async function verify() {
  const username = 'snehilsr91';
  console.log(`Verifying stats refresh for: ${username}`);
  
  try {
    const user = await prisma.user.findFirst({ where: { username } });
    if (!user) {
      console.log('User not found');
      return;
    }
    
    console.log('Triggering fetchStatsForUser...');
    await fetchStatsForUser(user.id);
    
    console.log('Checking PlatformStat...');
    const stats = await prisma.platformStat.findMany({ where: { userId: user.id } });
    
    stats.forEach(s => {
      console.log(`Platform: ${s.platformName}`);
      console.log(`Solved: ${s.problemsSolved}`);
      console.log(`Has History: ${!!s.submissionHistory}`);
      if (s.submissionHistory) {
        console.log('History Keys:', Object.keys(s.submissionHistory).length);
      }
      console.log(`Has Recent Activity: ${!!s.recentActivity}`);
      if (s.recentActivity) {
        console.log('Recent Activity Items:', Array.isArray(s.recentActivity) ? s.recentActivity.length : 'Not an array');
      }
      console.log(`Has Tag Counts: ${!!s.tagCounts}`);
      if (s.tagCounts) {
        console.log('Tag Count Keys:', Object.keys(s.tagCounts).length);
      }
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verify();
