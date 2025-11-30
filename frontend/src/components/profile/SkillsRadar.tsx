import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";

interface Skill {
  name: string;
  level: number; // 0-100
}

export function SkillsRadar({ profile }: { profile?: any }) {
  const [skills, setSkills] = useState<Skill[]>([])
  const { user } = useAuth()
  useEffect(() => {
    const effective = profile || user?.profile
    const handle = effective?.codeforces
    if (!handle) return
    api.safeGet(`/integrations/codeforces/${encodeURIComponent(handle)}`).then((resp) => {
      const tagCounts: Record<string, number> = {}
      for (const p of (resp?.solvedProblems || [])) {
        for (const t of (p.tags || [])) tagCounts[t] = (tagCounts[t] || 0) + 1
      }
      const entries = Object.entries(tagCounts)
      const max = Math.max(1, ...entries.map(([_, c]) => c))
      const top = entries.sort((a,b) => b[1]-a[1]).slice(0,8)
      setSkills(top.map(([name, count]) => ({ name, level: Math.round((count / max) * 100) })))
    })
  }, [profile?.codeforces, user?.profile?.codeforces])

  const maxLevel = 100;
  const centerX = 150;
  const centerY = 150;
  const radius = 100;

  const points = useMemo(() => {
    const arr = skills.length ? skills : []
    return arr.map((skill, index) => {
      const angle = (Math.PI * 2 * index) / Math.max(arr.length, 1) - Math.PI / 2;
      const x = centerX + (radius * skill.level / maxLevel) * Math.cos(angle);
      const y = centerY + (radius * skill.level / maxLevel) * Math.sin(angle);
      return { x, y, skill };
    });
  }, [skills]);

  const polygonPoints = points.map(p => `${p.x},${p.y}`).join(' ');

  const gridLevels = [25, 50, 75, 100];

  return (
    <div className="flex flex-col items-center">
      <svg width="300" height="300" viewBox="0 0 300 300" className="max-w-full">
        {/* Grid circles */}
        {gridLevels.map((level) => (
          <circle
            key={level}
            cx={centerX}
            cy={centerY}
            r={(radius * level) / maxLevel}
            fill="none"
            stroke="hsl(var(--border))"
            strokeWidth="1"
            opacity="0.5"
          />
        ))}

        {/* Axis lines */}
        {(skills.length ? skills : Array.from({ length: 8 }, (_, i) => ({ name: '', level: 0 }))).map((_, index) => {
          const angle = (Math.PI * 2 * index) / Math.max((skills.length || 8), 1) - Math.PI / 2;
          const x = centerX + radius * Math.cos(angle);
          const y = centerY + radius * Math.sin(angle);
          return (
            <line
              key={index}
              x1={centerX}
              y1={centerY}
              x2={x}
              y2={y}
              stroke="hsl(var(--border))"
              strokeWidth="1"
              opacity="0.3"
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPoints}
          fill="hsl(var(--primary) / 0.2)"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
        />

        {/* Data points */}
        {points.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r="4"
            fill="hsl(var(--primary))"
          />
        ))}

        {/* Labels */}
        {skills.map((skill, index) => {
          const angle = (Math.PI * 2 * index) / Math.max(skills.length, 1) - Math.PI / 2;
          const labelRadius = radius + 25;
          const x = centerX + labelRadius * Math.cos(angle);
          const y = centerY + labelRadius * Math.sin(angle);
          return (
            <text
              key={index}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-xs fill-muted-foreground"
            >
              {skill.name}
            </text>
          );
        })}
      </svg>

      {/* Skills list */}
      <div className="grid grid-cols-2 gap-2 w-full mt-4">
        {skills.map((skill) => (
          <div key={skill.name} className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{skill.name}</span>
            <span className="text-sm font-medium text-primary">{skill.level}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
