import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PlatformStat {
  platform: string;
  handle: string;
  rating?: number | null;
  solved: number;
  color: string;
  url: string;
}

interface PlatformStatRecord {
    platformName: string;
    username: string;
    problemsSolved: number;
    currentRating: number | null;
}

export function PlatformStats({ platformStats, userId, onUpdate }: { platformStats?: PlatformStatRecord[], userId?: string, onUpdate?: () => void }) {
  const { user } = useAuth()
  const [refreshing, setRefreshing] = useState(false)
  const isOwnProfile = user?.id === userId

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await api.post('/users/me/refresh-stats')
      if (onUpdate) onUpdate()
    } catch (e) {
      console.error(e)
    } finally {
      setRefreshing(false)
    }
  }

  // Map backend stats to UI stats
  const stats: PlatformStat[] = []
  
  if (platformStats) {
      const map: Record<string, PlatformStatRecord> = {}
      platformStats.forEach(p => map[p.platformName] = p)
      
      // Order: Rated (LC, CF, CC, HE) -> Unrated (GFG, AtCoder, Code360, Coderbyte)
      
      // 1. LeetCode
      if (map['LEETCODE']) {
          stats.push({
              platform: 'LeetCode',
              handle: map['LEETCODE'].username,
              rating: map['LEETCODE'].currentRating,
              solved: map['LEETCODE'].problemsSolved,
              color: 'text-yellow-500',
              url: `https://leetcode.com/${map['LEETCODE'].username}`
          })
      }
      // 2. Codeforces
      if (map['CODEFORCES']) {
          stats.push({
              platform: 'Codeforces',
              handle: map['CODEFORCES'].username,
              rating: map['CODEFORCES'].currentRating,
              solved: map['CODEFORCES'].problemsSolved,
              color: 'text-red-500',
              url: `https://codeforces.com/profile/${map['CODEFORCES'].username}`
          })
      }
      // 3. CodeChef
      if (map['CODECHEF']) {
          stats.push({
              platform: 'CodeChef',
              handle: map['CODECHEF'].username,
              rating: map['CODECHEF'].currentRating,
              solved: map['CODECHEF'].problemsSolved,
              color: 'text-orange-500',
              url: `https://www.codechef.com/users/${map['CODECHEF'].username}`
          })
      }
      // 4. HackerEarth
      if (map['HACKEREARTH']) {
          stats.push({
              platform: 'HackerEarth',
              handle: map['HACKEREARTH'].username,
              rating: map['HACKEREARTH'].currentRating,
              solved: map['HACKEREARTH'].problemsSolved,
              color: 'text-blue-600',
              url: `https://www.hackerearth.com/@${map['HACKEREARTH'].username}`
          })
      }
      
      // Unrated / Others
      // 5. GeeksforGeeks
      if (map['GEEKSFORGEEKS']) {
          stats.push({
              platform: 'GeeksforGeeks',
              handle: map['GEEKSFORGEEKS'].username,
              rating: null, // No rating shown
              solved: map['GEEKSFORGEEKS'].problemsSolved,
              color: 'text-green-500',
              url: `https://auth.geeksforgeeks.org/user/${map['GEEKSFORGEEKS'].username}`
          })
      }
      // 6. AtCoder
      if (map['ATCODER']) {
          stats.push({
              platform: 'AtCoder',
              handle: map['ATCODER'].username,
              rating: map['ATCODER'].currentRating,
              solved: map['ATCODER'].problemsSolved,
              color: 'text-gray-800 dark:text-gray-200',
              url: `https://atcoder.jp/users/${map['ATCODER'].username}`
          })
      }
      // 7. CodeStudio
      if (map['CODE360']) {
          stats.push({
              platform: 'Code360',
              handle: map['CODE360'].username,
              rating: null,
              solved: map['CODE360'].problemsSolved,
              color: 'text-orange-600',
              url: `https://www.naukri.com/code360/profile/${map['CODE360'].username}`
          })
      }
      // 8. Coderbyte
      if (map['CODERBYTE']) {
          stats.push({
              platform: 'Coderbyte',
              handle: map['CODERBYTE'].username,
              rating: null,
              solved: map['CODERBYTE'].problemsSolved,
              color: 'text-purple-500',
              url: `https://coderbyte.com/profile/${map['CODERBYTE'].username}`
          })
      }
  }

  return (
    <div className="space-y-4">
      {isOwnProfile && (
        <div className="flex justify-end -mt-2 mb-2">
           <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={handleRefresh} disabled={refreshing}>
             <RefreshCw className={cn("h-3 w-3 mr-2", refreshing && "animate-spin")} />
             {refreshing ? 'Refreshing...' : 'Refresh Stats'}
           </Button>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {stats.length === 0 && (
          <div className="p-4 rounded-xl bg-secondary/50 col-span-full text-center text-sm text-muted-foreground">Connect a platform handle in your profile to see stats.</div>
        )}
        {stats.map((stat) => (
          <a
            key={stat.platform}
            href={stat.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-colors cursor-pointer group"
          >
            <div className="space-y-1">
              <div className="font-medium group-hover:text-primary transition-colors">{stat.platform}</div>
              <div className="text-sm text-muted-foreground">@{stat.handle}</div>
            </div>
            <div className="text-right space-y-1">
              {stat.rating !== undefined && stat.rating !== null && (
                <div className={cn("font-bold", stat.color)}>{Math.round(Number(stat.rating))}</div>
              )}
              <div className="text-sm text-foreground">{stat.solved} solved</div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
