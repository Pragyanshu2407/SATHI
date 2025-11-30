async function test() {
  const code = 'ARRAYN' // from previous sample
  try {
    console.log('Trying /api/contests/PRACTICE/problems/' + code)
    const r1 = await fetch(`https://www.codechef.com/api/contests/PRACTICE/problems/${code}`)
    const d1 = await r1.json()
    console.log('User Tags:', d1.user_tags)
    console.log('Computed Tags:', d1.computed_tags)
  } catch(e) { console.log('R1 failed', e.message) }
}
test()
