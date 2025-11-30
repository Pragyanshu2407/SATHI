export const TOPIC_MAPPING: Record<string, string> = {
  'dp': 'Dynamic Programming',
  'dynamic programming': 'Dynamic Programming',
  'dfs': 'Depth-First Search',
  'depth first search': 'Depth-First Search',
  'bfs': 'Breadth-First Search',
  'breadth first search': 'Breadth-First Search',
  'dsu': 'Disjoint Set Union',
  'disjoint set': 'Disjoint Set Union',
  'disjoint set union': 'Disjoint Set Union',
  'union find': 'Disjoint Set Union',
  'math': 'Math',
  'maths': 'Math',
  'mathematics': 'Math',
  'number theory': 'Number Theory',
  'greedy': 'Greedy',
  'graph': 'Graphs',
  'graphs': 'Graphs',
  'tree': 'Trees',
  'trees': 'Trees',
  'string': 'Strings',
  'strings': 'Strings',
  'array': 'Arrays',
  'arrays': 'Arrays',
  'binary search': 'Binary Search',
  'bit manipulation': 'Bit Manipulation',
  'bitmask': 'Bit Manipulation',
  'two pointers': 'Two Pointers',
  'sorting': 'Sorting',
  'sort': 'Sorting',
  'stack': 'Stack',
  'stacks': 'Stack',
  'queue': 'Queue',
  'queues': 'Queue',
  'heap': 'Heap',
  'heaps': 'Heap',
  'priority queue': 'Heap',
  'hashing': 'Hashing',
  'hash table': 'Hashing',
  'hash map': 'Hashing',
  'recursion': 'Recursion',
  'backtracking': 'Backtracking',
  'geometry': 'Geometry',
  'combinatorics': 'Combinatorics',
  'probability': 'Probability',
  'game theory': 'Game Theory',
  'interactive': 'Interactive',
  'constructive algorithms': 'Constructive Algorithms',
  'implementation': 'Implementation',
  'brute force': 'Brute Force',
  'divide and conquer': 'Divide and Conquer',
  'sliding window': 'Sliding Window',
  'trie': 'Trie',
  'segment tree': 'Segment Tree',
  'fenwick tree': 'Fenwick Tree',
  'binary indexed tree': 'Fenwick Tree',
  'shortest path': 'Shortest Path',
  'dijkstra': 'Shortest Path',
  'minimum spanning tree': 'Minimum Spanning Tree',
  'mst': 'Minimum Spanning Tree',
  'topological sort': 'Topological Sort',
  'flow': 'Network Flow',
  'max flow': 'Network Flow',
  'min cost max flow': 'Network Flow'
}

export const normalizeTopic = (topic: string): string => {
  if (!topic) return topic
  const lower = topic.toLowerCase().trim()
  return TOPIC_MAPPING[lower] || topic
}

export const normalizeTopics = (topics: string[]): string[] => {
  if (!topics || !Array.isArray(topics)) return []
  const unique = new Set<string>()
  topics.forEach(t => {
    const normalized = normalizeTopic(t)
    // Capitalize if not in mapping but looks like a word
    const final = TOPIC_MAPPING[t.toLowerCase().trim()] 
      ? normalized 
      : normalized.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase())
    
    if (final) unique.add(final)
  })
  return Array.from(unique).sort()
}
