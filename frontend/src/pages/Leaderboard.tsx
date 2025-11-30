import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trophy, Search, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Link } from "react-router-dom";

type Row = { rank: number; user: { id: string; displayName: string; username: string; avatarUrl?: string }, posts: number, followers: number, problems: number }

const Leaderboard = () => {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api.safeGet('/users/leaderboard').then((data) => {
      setRows(data?.rows || [])
      setLoading(false)
    })
  }, [])
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Trophy className="h-4 w-4" />
              Global Rankings
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">
              <span className="text-gradient">Leaderboard</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              See how you rank against the best competitive programmers worldwide based on combined performance across all platforms.
            </p>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search users..." 
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="secondary">All Time</Button>
              <Button variant="outline">This Week</Button>
              <Button variant="outline">This Month</Button>
            </div>
          </div>

          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[rows[0], rows[1], rows[2]].filter(Boolean).map((row, index) => {
              const position = index + 1;
              const colors = {
                1: "from-yellow-500/20 to-yellow-600/10 border-yellow-500/30",
                2: "from-zinc-400/20 to-zinc-500/10 border-zinc-400/30",
                3: "from-amber-700/20 to-amber-800/10 border-amber-700/30",
              };
              return (
                <Link to={`/profile?u=${row.user.username}`} key={row.rank} className={cn(
                  "relative p-6 rounded-2xl bg-gradient-to-br border transition-all hover:scale-105",
                  colors[position as keyof typeof colors]
                )}>
                  <div className="absolute top-4 right-4 text-4xl font-bold opacity-20">#{row.rank}</div>
                  <div className="flex flex-col items-center text-center">
                    <Avatar className="h-20 w-20 border-2 border-primary/20 mb-4">
                      <AvatarImage src={row.user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${row.user.username}`} />
                      <AvatarFallback>{row.user.displayName[0]}</AvatarFallback>
                    </Avatar>
                    <h3 className="text-xl font-bold">{row.user.displayName}</h3>
                    <div className="mt-3 grid grid-cols-3 gap-4 w-full max-w-xs">
                      <div className="text-center">
                        <div className="text-lg font-bold">{row.followers}</div>
                        <div className="text-xs text-muted-foreground">Followers</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold">{row.posts}</div>
                        <div className="text-xs text-muted-foreground">Posts</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-primary">{row.problems}</div>
                        <div className="text-xs text-muted-foreground">Problems</div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Leaderboard Table */}
          <div className="rounded-2xl border border-border/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-secondary/50 border-b border-border/50">
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Rank</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">User</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Problems</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td className="px-6 py-4" colSpan={4}>Loading...</td></tr>
                  )}
                  {!loading && rows.length === 0 && (
                    <tr><td className="px-6 py-4" colSpan={4}>No rankings yet</td></tr>
                  )}
                  {!loading && rows.map((row) => (
                    <tr 
                      key={row.rank} 
                      className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <span className={cn(
                          "font-bold",
                          row.rank <= 3 && "text-primary"
                        )}>
                          #{row.rank}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Link to={`/profile?u=${row.user.username}`} className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={row.user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${row.user.username}`} />
                            <AvatarFallback>{row.user.displayName[0]}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium hover:text-primary transition-colors">{row.user.displayName}</span>
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary">{row.problems}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className={cn("flex items-center gap-1 text-muted-foreground")}> 
                          <Minus className="h-4 w-4" />
                          <span>—</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="flex justify-center mt-8">
            <div className="flex gap-2">
              <Button variant="outline" size="sm">Previous</Button>
              <Button variant="secondary" size="sm">1</Button>
              <Button variant="outline" size="sm">2</Button>
              <Button variant="outline" size="sm">3</Button>
              <Button variant="outline" size="sm">Next</Button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Leaderboard;
