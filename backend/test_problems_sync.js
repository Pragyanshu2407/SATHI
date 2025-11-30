const { syncProblems } = require('./src/services/problems')

async function test() {
  try {
    await syncProblems()
    console.log('Sync test complete')
  } catch (e) {
    console.error('Sync test failed:', e)
  }
}

test()
