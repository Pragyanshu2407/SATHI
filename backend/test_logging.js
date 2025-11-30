// Native fetch

async function testLogging() {
  try {
    // Attempt login with non-existent user to trigger log
    await fetch('http://localhost:4000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'non_existent_user', password: 'password' })
    })
    console.log('Request sent')
  } catch (e) {
    console.error(e)
  }
}

testLogging()
