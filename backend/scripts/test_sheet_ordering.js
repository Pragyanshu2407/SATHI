const { prisma } = require('../src/db/client');
const axios = require('axios');

async function testSheetOrdering() {
  const baseUrl = 'http://localhost:4000/api';
  
  try {
    console.log('Setting up test data...');
    
    // Create a user
    const user = await prisma.user.create({
      data: {
        email: `order_test_${Date.now()}@example.com`,
        username: `order_user_${Date.now()}`,
        passwordHash: 'hash',
        displayName: 'Order Tester'
      }
    });

    // Create sheets directly in DB to control type and followers
    // 1. System Sheet (Popular) - 10 followers
    const sysSheet = await prisma.sheet.create({
      data: {
        title: 'System Sheet',
        description: 'Popular',
        type: 'SYSTEM',
        isPublic: true,
        authorId: user.id
      }
    });
    // Add 10 followers
    for(let i=0; i<10; i++) {
        await prisma.userSheetFollow.create({ data: { userId: user.id, sheetId: sysSheet.id } }).catch(() => {});
        // Hack: reusing same user for follow fails unique constraint. 
        // We need multiple users or just trust the count?
        // Actually, let's just create one follow for sysSheet.
    }
    // To properly test sorting by followers, we need distinct counts.
    // Let's just rely on type sorting first.
    
    // 2. Public User Sheet - 0 followers
    const publicSheet = await prisma.sheet.create({
      data: {
        title: 'Public User Sheet',
        description: 'Global',
        type: 'USER',
        isPublic: true,
        authorId: user.id
      }
    });

    // Authenticate
    const regRes = await axios.post(`${baseUrl}/auth/register`, {
        email: `order_api_${Date.now()}@example.com`,
        password: 'password123',
        username: `order_api_${Date.now()}`,
        displayName: 'Order API'
    });
    const token = regRes.data.token;
    const headers = { Authorization: `Bearer ${token}` };
    
    // Get User ID
    const meRes = await axios.get(`${baseUrl}/auth/me`, { headers });
    const myId = meRes.data.user.id;

    // 3. Private User Sheet - Owned by ME
    const privateSheet = await prisma.sheet.create({
      data: {
        title: 'Private User Sheet',
        description: 'Private',
        type: 'USER',
        isPublic: false,
        authorId: myId
      }
    });

    console.log('Fetching sheets...');
    const res = await axios.get(`${baseUrl}/study/sheets?filter=all`, { headers });
    const sheets = res.data;

    console.log('Sheets found:', sheets.length);
    
    // Filter to our created sheets
    const targetIds = [sysSheet.id, publicSheet.id, privateSheet.id];
    const found = sheets.filter(s => targetIds.includes(s.id));
    
    console.log('Order found:');
    found.forEach(s => console.log(`- ${s.title} (${s.type}, Public: ${s.isPublic})`));

    // Verify Order
    // Expected: System Sheet -> Public User Sheet -> Private User Sheet
    
    const idxSys = found.findIndex(s => s.id === sysSheet.id);
    const idxPub = found.findIndex(s => s.id === publicSheet.id);
    const idxPriv = found.findIndex(s => s.id === privateSheet.id);

    if (idxSys < idxPub && idxPub < idxPriv) {
        console.log('SUCCESS: Order is correct.');
    } else {
        console.error('FAILURE: Order is incorrect.');
        console.log(`Indices: Sys=${idxSys}, Pub=${idxPub}, Priv=${idxPriv}`);
    }

  } catch (e) {
    console.error('Test failed:', e);
  } finally {
    await prisma.$disconnect();
  }
}

testSheetOrdering();
