const { prisma } = require('../src/db/client');
const axios = require('axios');

async function testFollowedFilter() {
  const baseUrl = 'http://localhost:4000/api';
  
  try {
    // Register a temp user
    const regRes = await axios.post(`${baseUrl}/auth/register`, {
        email: `filter_test_${Date.now()}@example.com`,
        password: 'password123',
        username: `filter_test_${Date.now()}`,
        displayName: 'Filter Tester'
    });
    const token = regRes.data.token;
    const userId = regRes.data.user.id;
    const headers = { Authorization: `Bearer ${token}` };

    // Create a sheet
    const sheet = await prisma.sheet.create({
      data: {
        title: 'Filter Test Sheet',
        description: 'Testing filter',
        type: 'USER',
        isPublic: true,
        authorId: userId
      }
    });

    // Follow it
    await axios.post(`${baseUrl}/study/sheets/${sheet.id}/follow`, {}, { headers });

    // Fetch with filter=followed
    console.log('Fetching followed sheets...');
    const res = await axios.get(`${baseUrl}/study/sheets?filter=followed`, { headers });
    const found = res.data.find(s => s.id === sheet.id);

    if (found) {
        console.log(`Found sheet: ${found.title}`);
        console.log('SUCCESS: Followed filter works.');
    } else {
        console.error('FAILURE: Sheet not found in followed filter.');
    }

  } catch (e) {
    console.error('Test failed:', e.response?.data || e.message);
  } finally {
    await prisma.$disconnect();
  }
}

testFollowedFilter();
