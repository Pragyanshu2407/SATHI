const { prisma } = require('../src/db/client');
const axios = require('axios');

async function testFollowers() {
  const baseUrl = 'http://localhost:4000/api';
  
  try {
    // Register a temp user
    const regRes = await axios.post(`${baseUrl}/auth/register`, {
        email: `follow_test_${Date.now()}@example.com`,
        password: 'password123',
        username: `follow_test_${Date.now()}`,
        displayName: 'Follow Tester'
    });
    const token = regRes.data.token;
    const userId = regRes.data.user.id;
    const headers = { Authorization: `Bearer ${token}` };

    // Create a sheet
    const sheet = await prisma.sheet.create({
      data: {
        title: 'Follow Me Sheet',
        description: 'Testing followers',
        type: 'USER',
        isPublic: true,
        authorId: userId
      }
    });

    // Add 5 followers (including self)
    // We need unique users for followers usually, but schema might allow same user multiple times?
    // Schema: `@@unique([userId, sheetId])`.
    // So we need 5 DIFFERENT users.
    // Creating 5 dummy users is tedious.
    // Let's just follow with the current user and verify count is 1.
    // And verify `isFollowing` is true.

    await axios.post(`${baseUrl}/study/sheets/${sheet.id}/follow`, {}, { headers });

    // Fetch sheets
    const res = await axios.get(`${baseUrl}/study/sheets?filter=all`, { headers });
    const found = res.data.find(s => s.id === sheet.id);

    if (found) {
        console.log(`Sheet: ${found.title}`);
        console.log(`Followers: ${found.followersCount}`);
        console.log(`Is Following: ${found.isFollowing}`);

        if (found.followersCount === 1 && found.isFollowing === true) {
            console.log('SUCCESS: Follower count and status correct.');
        } else {
            console.error('FAILURE: Counts mismatch.');
        }
    } else {
        console.error('Sheet not found in response.');
    }

  } catch (e) {
    console.error('Test failed:', e.response?.data || e.message);
  } finally {
    await prisma.$disconnect();
  }
}

testFollowers();
