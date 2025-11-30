const { normalizeTopics } = require('./src/utils/topicNormalizer')
const staticData = require('./src/services/problems/gfg_data.json')

console.log('Testing Normalization...')
const p = staticData[0]
console.log('Input:', p.topics)
const normalized = normalizeTopics(p.topics)
console.log('Output:', normalized)

console.log('Testing CodeChef Normalization...')
const ccTags = ['au_hackers', 'dp', 'binary-search']
console.log('Input:', ccTags)
console.log('Output:', normalizeTopics(ccTags))
