const { prisma } = require('../src/db/client');
const axios = require('axios');

async function testGlobalFeed() {
  const baseUrl = 'http://localhost:4000/api';
  
  try {
    // Register User A
    const regA = await axios.post(`${baseUrl}/auth/register`, {
        email: `feed_a_${Date.now()}@example.com`,
        password: 'password123',
        username: `feed_a_${Date.now()}`,
        displayName: 'User A'
    });
    const tokenA = regA.data.token;
    await axios.post(`${baseUrl}/social/posts`, { content: 'Post from A' }, { headers: { Authorization: `Bearer ${tokenA}` } });

    // Register User B
    const regB = await axios.post(`${baseUrl}/auth/register`, {
        email: `feed_b_${Date.now()}@example.com`,
        password: 'password123',
        username: `feed_b_${Date.now()}`,
        displayName: 'User B'
    });
    const tokenB = regB.data.token;
    await axios.post(`${baseUrl}/social/posts`, { content: 'Post from B' }, { headers: { Authorization: `Bearer ${tokenB}` } });

    // Register User C (Me)
    const regC = await axios.post(`${baseUrl}/auth/register`, {
        email: `feed_c_${Date.now()}@example.com`,
        password: 'password123',
        username: `feed_c_${Date.now()}`,
        displayName: 'User C'
    });
    const tokenC = regC.data.token;
    const headersC = { Authorization: `Bearer ${tokenC}` };

    // 1. Check Following Feed (Should be empty)
    console.log('Checking Following Feed...');
    const resFollowing = await axios.get(`${baseUrl}/social/feed?type=following`, { headers: headersC });
    if (resFollowing.data.posts.length === 0) {
        console.log('SUCCESS: Following feed is empty.');
    } else {
        console.error('FAILURE: Following feed has posts:', resFollowing.data.posts.length);
    }

    // 2. Check Global Feed (Should have A and B)
    console.log('Checking Global Feed...');
    const resGlobal = await axios.get(`${baseUrl}/social/feed?type=global`, { headers: headersC });
    const posts = resGlobal.data.posts;
    const hasA = posts.some(p => p.content === 'Post from A');
    const hasB = posts.some(p => p.content === 'Post from B');

    if (hasA && hasB) {
        console.log('SUCCESS: Global feed has posts from A and B.');
    } else {
        console.error('FAILURE: Global feed missing posts.');
        console.log('Posts found:', posts.map(p => p.content));
    }

  } catch (e) {
    console.error('Test failed:', e.response?.data || e.message);
  } finally {
    await prisma.$disconnect();
  }
}

testGlobalFeed();
