const axios = require('axios');

async function testUnifiedCreate() {
  const baseUrl = 'http://localhost:4000/api';
  let token = '';

  // 1. Register/Login
  try {
    console.log('Registering/Logging in...');
    const email = `test_unified_${Date.now()}@example.com`;
    const password = 'password123';
    
    try {
        const regRes = await axios.post(`${baseUrl}/auth/register`, {
            email,
            password,
            username: `unified_user_${Date.now()}`,
            displayName: 'Unified User'
        });
        token = regRes.data.token;
        console.log('Registered new user.');
    } catch (e) {
        const loginRes = await axios.post(`${baseUrl}/auth/login`, { email, password });
        token = loginRes.data.token;
        console.log('Logged in.');
    }
  } catch (e) {
    console.error('Auth failed:', e.response?.data || e.message);
    return;
  }

  const headers = { Authorization: `Bearer ${token}` };

  // 2. Search for problems to get IDs
  let problemIds = [];
  try {
    const searchRes = await axios.get(`${baseUrl}/study/problems/search?q=Sum`, { headers });
    if (searchRes.data.length >= 2) {
        problemIds = searchRes.data.slice(0, 2).map(p => p.id);
        console.log('Found problems:', problemIds);
    } else {
        console.log('Not enough problems found, skipping full test.');
        return;
    }
  } catch (e) {
    console.error('Search failed:', e.message);
    return;
  }

  // 3. Create Sheet with Nested Data
  try {
    console.log('Creating unified sheet...');
    const payload = {
        title: 'Unified Sheet Test',
        description: 'Testing nested creation',
        isPublic: true,
        sections: [
            {
                title: 'Section 1',
                problems: [problemIds[0]]
            },
            {
                title: 'Section 2',
                problems: []
            }
        ],
        ungroupedProblems: [problemIds[1]]
    };

    const res = await axios.post(`${baseUrl}/study/sheets`, payload, { headers });
    const sheetId = res.data.id;
    console.log('Sheet created:', sheetId);

    // 4. Verify Structure
    const sheetRes = await axios.get(`${baseUrl}/study/sheets/${sheetId}`, { headers });
    const sheet = sheetRes.data;
    
    console.log('Verifying structure...');
    if (sheet.sections.length !== 2) console.error('Expected 2 sections, got', sheet.sections.length);
    if (sheet.sections[0].problems.length !== 1) console.error('Expected 1 problem in section 1, got', sheet.sections[0].problems.length);
    if (sheet.ungroupedProblems.length !== 1) console.error('Expected 1 ungrouped problem, got', sheet.ungroupedProblems.length);

    if (sheet.sections.length === 2 && sheet.sections[0].problems.length === 1 && sheet.ungroupedProblems.length === 1) {
        console.log('Verification SUCCESS!');
    } else {
        console.log('Verification FAILED.');
    }

  } catch (e) {
    console.error('Create unified sheet failed:', e.response?.data || e.message);
  }
}

testUnifiedCreate();
