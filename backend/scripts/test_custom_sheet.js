const axios = require('axios');

async function testCustomSheet() {
  const baseUrl = 'http://localhost:4000/api';
  let token = '';
  let sheetId = '';
  let sectionId = '';
  let problemId = ''; // We'll need a valid problem ID from DB
  let sheetProblemId = '';

  // 1. Login to get token
  // 1. Register/Login
  try {
    console.log('Registering/Logging in...');
    const email = `test_${Date.now()}@example.com`;
    const password = 'password123';
    
    // Try register first
    try {
        const regRes = await axios.post(`${baseUrl}/auth/register`, {
            email,
            password,
            username: `testuser_${Date.now()}`,
            displayName: 'Test User'
        });
        token = regRes.data.token;
        console.log('Registered new user.');
    } catch (e) {
        // If register fails (e.g. duplicate), try login (though with random email this shouldn't happen)
        console.log('Register failed, trying login...');
        const loginRes = await axios.post(`${baseUrl}/auth/login`, { email, password });
        token = loginRes.data.token;
        console.log('Logged in.');
    }
  } catch (e) {
    console.error('Auth failed:', e.response?.data || e.message);
    return;
  }

  const headers = { Authorization: `Bearer ${token}` };

  // 2. Create a new sheet
  try {
    console.log('Creating sheet...');
    const res = await axios.post(`${baseUrl}/study/sheets`, {
      title: 'Test Custom Sheet',
      description: 'Created by verification script',
      isPublic: false
    }, { headers });
    sheetId = res.data.id;
    console.log('Sheet created:', sheetId);
  } catch (e) {
    console.error('Create sheet failed:', e.response?.data || e.message);
    return;
  }

  // 3. Update sheet
  try {
    console.log('Updating sheet...');
    await axios.put(`${baseUrl}/study/sheets/${sheetId}`, {
      title: 'Updated Sheet Title',
      description: 'Updated description',
      isPublic: true
    }, { headers });
    console.log('Sheet updated.');
  } catch (e) {
    console.error('Update sheet failed:', e.response?.data || e.message);
  }

  // 4. Add Section
  try {
    console.log('Adding section...');
    const res = await axios.post(`${baseUrl}/study/sheets/${sheetId}/sections`, {
      title: 'Test Section'
    }, { headers });
    sectionId = res.data.id;
    console.log('Section added:', sectionId);
  } catch (e) {
    console.error('Add section failed:', e.response?.data || e.message);
  }

  // 5. Search Problem (to get an ID)
  try {
    console.log('Searching problems...');
    const res = await axios.get(`${baseUrl}/study/problems/search?q=Sum`, { headers });
    if (res.data.length > 0) {
      problemId = res.data[0].id;
      console.log('Found problem:', problemId, res.data[0].title);
    } else {
      console.warn('No problems found matching "Sum". Skipping add problem test.');
    }
  } catch (e) {
    console.error('Search problems failed:', e.response?.data || e.message);
  }

  // 6. Add Problem to Section
  if (problemId) {
    try {
      console.log('Adding problem to section...');
      const res = await axios.post(`${baseUrl}/study/sheets/${sheetId}/problems`, {
        problemIds: [problemId],
        sectionId: sectionId
      }, { headers });
      console.log('Problem added.');
      
      // Get sheet to find sheetProblemId
      const sheetRes = await axios.get(`${baseUrl}/study/sheets/${sheetId}`, { headers });
      const section = sheetRes.data.sections.find(s => s.id === sectionId);
      const sp = section.problems.find(p => p.id === problemId); // Note: API returns problem object with sheetProblemId inside?
      // Wait, my API update added `sheetProblemId` to the mapped object.
      // Let's check the structure.
      if (sp && sp.sheetProblemId) {
          sheetProblemId = sp.sheetProblemId;
          console.log('SheetProblemId found:', sheetProblemId);
      } else {
          console.error('Could not find sheetProblemId in response', sp);
      }

    } catch (e) {
      console.error('Add problem failed:', e.response?.data || e.message);
    }
  }

  // 7. Remove Problem
  if (sheetProblemId) {
    try {
      console.log('Removing problem...');
      await axios.delete(`${baseUrl}/study/sheets/${sheetId}/problems/${sheetProblemId}`, { headers });
      console.log('Problem removed.');
    } catch (e) {
      console.error('Remove problem failed:', e.response?.data || e.message);
    }
  }

  // 8. Delete Section
  try {
    console.log('Deleting section...');
    await axios.delete(`${baseUrl}/study/sheets/${sheetId}/sections/${sectionId}`, { headers });
    console.log('Section deleted.');
  } catch (e) {
    console.error('Delete section failed:', e.response?.data || e.message);
  }

  // 9. Delete Sheet
  try {
    console.log('Deleting sheet...');
    await axios.delete(`${baseUrl}/study/sheets/${sheetId}`, { headers });
    console.log('Sheet deleted.');
  } catch (e) {
    console.error('Delete sheet failed:', e.response?.data || e.message);
  }
}

testCustomSheet();
