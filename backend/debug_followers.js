const { prisma } = require('./src/db/client');

async function debug() {
  const user = await prisma.user.findFirst({
    where: { username: 'snehilsr91' } // Assuming this is the user
  });

  if (!user) {
    console.log('User not found');
    return;
  }

  console.log('User:', user.username, user.id);

  // 1. Manual Counts
  const followersCountManual = await prisma.follow.count({
    where: { followingId: user.id }
  });
  const followingCountManual = await prisma.follow.count({
    where: { followerId: user.id }
  });

  console.log('Manual Followers Count (followingId = user):', followersCountManual);
  console.log('Manual Following Count (followerId = user):', followingCountManual);

  // 2. Relation Counts
  const userWithCounts = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      _count: {
        select: {
          followers: true,
          following: true
        }
      }
    }
  });

  console.log('Relation Followers Count (_count.followers):', userWithCounts._count.followers);
  console.log('Relation Following Count (_count.following):', userWithCounts._count.following);

  if (userWithCounts._count.followers === followersCountManual) {
    console.log('SUCCESS: Followers count matches manual count.');
  } else {
    console.log('FAIL: Followers count mismatch.');
  }
}

debug()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
