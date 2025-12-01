import { useMemo } from "react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface Skill {
  name: string;
  level: number; // 0-100
  fullMark: number;
}

export function SkillsRadar({ platformStats }: { platformStats?: any[] }) {
  const data = useMemo(() => {
    if (!platformStats || !Array.isArray(platformStats)) return []
    
    // Find LeetCode stats
    const lc = platformStats.find(s => s.platformName === 'LEETCODE')
    if (!lc || !lc.tagCounts) return []
    
    const tags = lc.tagCounts as Record<string, number>
    
    // Map specific tags to our categories
    // Categories: Arrays, Strings, DP, Graphs, Trees, Math, Binary Search, Greedy
    
    const categories = {
      'Arrays': ['Array'],
      'Strings': ['String'],
      'DP': ['Dynamic Programming'],
      'Graphs': ['Graph', 'Breadth-First Search', 'Depth-First Search', 'Union Find'],
      'Trees': ['Tree', 'Binary Tree', 'Binary Search Tree'],
      'Math': ['Math', 'Bit Manipulation', 'Number Theory'],
      'Binary Search': ['Binary Search'],
      'Greedy': ['Greedy']
    }
    
    const result = Object.entries(categories).map(([cat, sourceTags]) => {
      let count = 0
      sourceTags.forEach(t => {
        count += (tags[t] || 0)
      })
      
      return { subject: cat, A: count, fullMark: 100 }
    })
    
    const maxVal = Math.max(...result.map(r => r.A)) || 1
    
    return result.map(r => ({
      ...r,
      A: Math.min(100, Math.round((r.A / Math.max(10, maxVal)) * 100)) // Normalize relative to max
    }))
  }, [platformStats])

  if (data.length === 0) {
     return (
        <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
            No skill data available
        </div>
     )
  }

  return (
    <div className="flex flex-col items-center w-full h-full min-h-[300px]">
      <div className="w-full h-[250px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
            <PolarGrid stroke="hsl(var(--border))" strokeOpacity={0.2} />
            <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
            <Radar
              name="Skills"
              dataKey="A"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="hsl(var(--primary))"
              fillOpacity={0.2}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Skills list */}
      <div className="grid grid-cols-2 gap-x-8 gap-y-2 w-full mt-2 px-4">
        {data.map((skill) => (
          <div key={skill.subject} className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{skill.subject}</span>
            <span className="font-medium text-primary">{skill.A}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
